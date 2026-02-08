/**
 * Storage Service - File-based persistence menggunakan node-persist
 * Menyimpan user settings dan digest history
 */

const storage = require('node-persist');
const path = require('path');

// Inisialisasi storage
const initStorage = async () => {
    await storage.init({
        dir: path.join(__dirname, '../data'),
        stringify: JSON.stringify,
        parse: JSON.parse,
        encoding: 'utf8',
        ttl: false,
    });
    console.log('📦 Storage initialized');
};

// ==================== USER SETTINGS ====================

/**
 * Simpan settings user (push token, waktu digest, topik, dll)
 * @param {string} deviceId - Unique device identifier
 * @param {object} settings - User settings object
 */
const saveUserSettings = async (deviceId, settings) => {
    const key = `settings_${deviceId}`;
    const existing = await storage.getItem(key) || {};
    const updated = {
        ...existing,
        ...settings,
        updatedAt: new Date().toISOString(),
    };
    await storage.setItem(key, updated);
    return updated;
};

/**
 * Ambil settings user
 * @param {string} deviceId 
 */
const getUserSettings = async (deviceId) => {
    const key = `settings_${deviceId}`;
    return await storage.getItem(key) || null;
};

/**
 * Ambil semua user settings (untuk scheduler)
 */
const getAllUserSettings = async () => {
    const allKeys = await storage.keys();
    const settingsKeys = allKeys.filter(k => k.startsWith('settings_'));
    const allSettings = [];

    for (const key of settingsKeys) {
        const settings = await storage.getItem(key);
        if (settings) {
            allSettings.push({
                deviceId: key.replace('settings_', ''),
                ...settings
            });
        }
    }
    return allSettings;
};

// ==================== DIGEST HISTORY ====================

/**
 * Simpan digest ke history
 * @param {string} deviceId 
 * @param {object} digest - { topic, content, sources, createdAt }
 */
const saveDigest = async (deviceId, digest) => {
    const key = `digest_history_${deviceId}`;
    const history = await storage.getItem(key) || [];

    const newDigest = {
        id: `digest_${Date.now()}`,
        ...digest,
        createdAt: new Date().toISOString(),
    };

    // Simpan max 50 digest terakhir
    history.unshift(newDigest);
    if (history.length > 50) {
        history.pop();
    }

    await storage.setItem(key, history);
    return newDigest;
};

/**
 * Ambil digest history
 * @param {string} deviceId 
 * @param {number} limit 
 */
const getDigestHistory = async (deviceId, limit = 20) => {
    const key = `digest_history_${deviceId}`;
    const history = await storage.getItem(key) || [];
    return history.slice(0, limit);
};

/**
 * Ambil single digest by ID
 */
const getDigestById = async (deviceId, digestId) => {
    const history = await getDigestHistory(deviceId, 50);
    return history.find(d => d.id === digestId) || null;
};

/**
 * Hapus digest by ID
 * @param {string} deviceId 
 * @param {string} digestId 
 */
const deleteDigest = async (deviceId, digestId) => {
    const key = `digest_history_${deviceId}`;
    const history = await storage.getItem(key) || [];

    // Filter out the digest to delete
    const updatedHistory = history.filter(d => d.id !== digestId);

    // Save updated history
    await storage.setItem(key, updatedHistory);

    return {
        success: true,
        deletedCount: history.length - updatedHistory.length,
    };
};

module.exports = {
    initStorage,
    saveUserSettings,
    getUserSettings,
    getAllUserSettings,
    saveDigest,
    getDigestHistory,
    getDigestById,
    deleteDigest,
};
