/**
 * Scheduler Service - Menggunakan node-schedule
 * Menjalankan digest generation otomatis berdasarkan waktu user
 */

const schedule = require('node-schedule');
const { Expo } = require('expo-server-sdk');
const storage = require('./storage');
const gemini = require('./gemini');

// Inisialisasi Expo SDK untuk push notifications
const expo = new Expo();

// Store active jobs
const activeJobs = new Map();

/**
 * Kirim push notification ke device
 * @param {string} pushToken - Expo push token
 * @param {object} digest - Digest content
 */
const sendPushNotification = async (pushToken, digest, sound = 'default') => {
    if (!Expo.isExpoPushToken(pushToken)) {
        console.error(`❌ Invalid Expo push token: ${pushToken}`);
        return { success: false, error: 'Invalid push token' };
    }

    const message = {
        to: pushToken,
        sound: sound || 'default', // Custom sound support
        title: `📰 Daily Digest: ${digest.topic}`,
        body: digest.content.substring(0, 100) + '...',
        data: {
            type: 'digest',
            digestId: digest.id,
            topic: digest.topic,
            topics: digest.topics, // Include topics array
        },
    };

    try {
        const chunks = expo.chunkPushNotifications([message]);
        const tickets = [];

        for (const chunk of chunks) {
            const ticketChunk = await expo.sendPushNotificationsAsync(chunk);
            tickets.push(...ticketChunk);
        }

        console.log(`✅ Push notification sent to ${pushToken} with sound: ${sound}`);
        return { success: true, tickets };
    } catch (error) {
        console.error('❌ Error sending push:', error);
        return { success: false, error: error.message };
    }
};

/**
 * Process digest untuk satu user
 * @param {object} userSettings 
 */
const processUserDigest = async (userSettings) => {
    const { deviceId, pushToken, topics, customPrompt, enabled, language, notificationSound } = userSettings;

    if (!enabled || !pushToken) {
        console.log(`⏭️ Skipping ${deviceId}: disabled or no push token`);
        return;
    }

    // Handle backward compatibility: if 'topic' exists, convert to array
    const topicsArray = topics || (userSettings.topic ? [userSettings.topic] : ['Technology']);
    console.log(`🔄 Processing digest for ${deviceId}, topics: ${topicsArray.join(', ')}`);

    // Generate digest with language support
    const result = await gemini.generateDigest(topicsArray, customPrompt, language || 'en');

    if (!result.success) {
        console.error(`❌ Failed to generate digest for ${deviceId}`);
        return;
    }

    // Save to history
    const savedDigest = await storage.saveDigest(deviceId, {
        topic: result.topic,
        topics: result.topics,
        content: result.content,
        sources: result.sources,
        language: result.language,
    });

    // Send push notification with custom sound
    await sendPushNotification(pushToken, savedDigest, notificationSound || 'default');

    console.log(`✅ Digest completed for ${deviceId}`);
};

/**
 * Check dan process semua user yang waktunya sudah tiba
 */
const checkAndProcessDigests = async () => {
    const now = new Date();
    const currentHour = now.getUTCHours();
    const currentMinute = now.getUTCMinutes();

    console.log(`⏰ Scheduler check at ${currentHour}:${currentMinute} UTC`);

    const allSettings = await storage.getAllUserSettings();

    for (const settings of allSettings) {
        if (!settings.digestTime || !settings.enabled) continue;

        // digestTime disimpan dalam format "HH:MM" UTC
        const [targetHour, targetMinute] = settings.digestTime.split(':').map(Number);

        // Check apakah waktunya match (dengan toleransi 1 menit)
        if (currentHour === targetHour && Math.abs(currentMinute - targetMinute) <= 1) {
            await processUserDigest(settings);
        }
    }
};

/**
 * Start scheduler - cek setiap menit
 */
const startScheduler = () => {
    // Jalankan setiap menit
    const job = schedule.scheduleJob('* * * * *', async () => {
        await checkAndProcessDigests();
    });

    activeJobs.set('main', job);
    console.log('🚀 Scheduler started - checking every minute');
};

/**
 * Stop scheduler
 */
const stopScheduler = () => {
    for (const [name, job] of activeJobs) {
        job.cancel();
        console.log(`🛑 Job ${name} cancelled`);
    }
    activeJobs.clear();
};

/**
 * Manual trigger untuk testing
 * @param {string} deviceId 
 */
const triggerManualDigest = async (deviceId) => {
    const settings = await storage.getUserSettings(deviceId);

    if (!settings) {
        return { success: false, error: 'User settings not found' };
    }

    // Handle topics array or single topic
    const topics = settings.topics || (settings.topic ? [settings.topic] : ['Technology']);

    // Generate digest with language
    const result = await gemini.generateDigest(
        topics,
        settings.customPrompt,
        settings.language || 'en'
    );

    if (!result.success) {
        return result;
    }

    // Save to history
    const savedDigest = await storage.saveDigest(deviceId, {
        topic: result.topic,
        topics: result.topics,
        content: result.content,
        sources: result.sources,
        language: result.language,
    });

    // Send push if token exists with custom sound
    if (settings.pushToken) {
        await sendPushNotification(
            settings.pushToken,
            savedDigest,
            settings.notificationSound || 'default'
        );
    }

    return {
        success: true,
        digest: savedDigest,
        notificationSent: !!settings.pushToken,
    };
};

module.exports = {
    startScheduler,
    stopScheduler,
    triggerManualDigest,
    sendPushNotification,
    processUserDigest,
};
