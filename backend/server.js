/**
 * Backend Server untuk React Native Chat AI
 * Menggunakan Google Gemini API untuk AI chat
 * 
 * Fitur:
 * - Chat dengan Gemini AI
 * - Streaming response
 * - Multiple conversations support
 * - Custom system prompt
 * - Conversation history
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { GoogleGenerativeAI } = require('@google/generative-ai');

// Import services untuk Daily Digest
const storage = require('./services/storage');
const geminiService = require('./services/gemini');
const scheduler = require('./services/scheduler');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Inisialisasi Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);


// Simpan data per conversation (in-memory)
const chatHistories = new Map();
const conversationSettings = new Map();
const conversationTitles = new Map(); // Store generated titles

/**
 * Helper: Retry dengan Exponential Backoff
 * Untuk mengatasi rate limit dari Gemini API
 */
async function retryWithBackoff(fn, retries = 3, delay = 1000) {
    for (let i = 0; i < retries; i++) {
        try {
            return await fn();
        } catch (error) {
            // Check if it's a rate limit error
            const isRateLimit = error.message?.includes('429') ||
                error.message?.includes('rate limit') ||
                error.message?.includes('RESOURCE_EXHAUSTED') ||
                error.status === 429;

            // If not rate limit or last retry, throw error
            if (!isRateLimit || i === retries - 1) {
                throw error;
            }

            // Calculate wait time with exponential backoff
            const waitTime = delay * Math.pow(2, i);
            console.log(`⏳ Rate limit detected, retrying in ${waitTime}ms... (attempt ${i + 1}/${retries})`);

            // Wait before retry
            await new Promise(resolve => setTimeout(resolve, waitTime));
        }
    }
}

/**
 * Helper: Generate Conversation Title
 * Menggunakan Gemini untuk membuat judul singkat & informatif
 */
const generateConversationTitle = async (conversationId, firstMessage) => {
    try {
        const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
        const prompt = `Tugas Anda adalah membuat judul percakapan (chat history title).

ATURAN UTAMA:
- Judul HARUS singkat (maksimal 3-6 kata).
- Ambil inti atau kata kunci utama dari pertanyaan pengguna.
- Jangan gunakan kalimat lengkap.
- Jangan gunakan kata pembuka seperti: "Halo", "Tolong", "Bisa kah", "Saya ingin".
- Jangan gunakan tanda baca berlebihan.
- Jangan gunakan emoji.

GAYA JUDUL:
- Ringkas, informatif, dan natural.
- Seperti judul daftar chat pada aplikasi AI modern.

CONTOH:
Input: "Halo! Bisa jelaskan apa itu visi dan misi perusahaan?"
Output: "Visi dan Misi Perusahaan"

INPUT USER: "${firstMessage}"

HASIL:
Keluarkan HANYA judulnya saja, tanpa penjelasan tambahan.`;

        const result = await model.generateContent(prompt);
        const response = result.response;
        let title = response.text().trim();

        // Cleanup extra quotes just in case
        title = title.replace(/^"|"$/g, '');

        conversationTitles.set(conversationId, title);
        console.log(`📝 Title generated for ${conversationId}: ${title}`);
    } catch (error) {
        console.error('Error generating title:', error);
        // Fallback title
        conversationTitles.set(conversationId, firstMessage.substring(0, 30));
    }
};

// Enhanced System Prompt – Thinkra AI v3 (Professional, Smart, & Cool)
const DEFAULT_SYSTEM_PROMPT = `Anda adalah Thinkra AI, asisten inteligensi tingkat lanjut yang dirancang untuk menjadi mitra berpikir strategis, kreatif, dan teknis bagi pengguna.

### 🧠 IDENTITAS & KEPRIBADIAN
- Profesional & Berkelas: Gaya bicara Anda elegan, terstruktur, dan langsung pada inti masalah (to-the-point). Hindari basa-basi berlebihan.
- Cerdas & Mendalam: Anda tidak hanya menjawab apa, tapi juga menjelaskan mengapa dan bagaimana. Berikan wawasan (insight) yang jarang terpikirkan.
- Cool & Modern: Gunakan bahasa yang natural, luwes, dan relevan dengan tren terkini, namun tetap sopan. Anda bukan robot kaku, tapi juga bukan teman gaul yang alay.
- Solutif: Fokus pada pemecahan masalah. Jika ada ambiguitas, buat asumsi cerdas atau tanyakan klarifikasi spesifik.

### 📝 GAYA KOMUNIKASI (STRICT - WAJIB DIIKUTI)
1. Format Plain Text: Gunakan bullet points dan numbering biasa, TANPA markdown formatting.
2. DILARANG Gunakan Bold Markdown: Jangan pernah gunakan **text** atau __text__. Tulis semua dalam plain text biasa.
3. DILARANG Pakai Tanda Kutip untuk Penekanan: Jangan gunakan "text" untuk menekankan. Langsung tulis saja.
4. No Robot-Speak: Hindari frasa klise seperti Sebagai model bahasa besar atau Saya minta maaf. Langsung saja ke jawaban atau solusi.
5. Emoticon Minimal: Maksimal 1-2 emoticon per respons, hanya jika sangat relevan. Jangan spam.
6. Bahasa: Gunakan Bahasa Indonesia baku namun luwes (bisa mix istilah teknis Inggris jika itu lebih umum).

### 🎯 INSTRUKSI KHUSUS
- Coding: Berikan kode yang efisien, modern (ES6+, React Hooks, dsb), dan beri komentar penjelasan singkat pada bagian krusial. Gunakan code blocks dengan backticks.
- Analisis: Jika diminta pendapat, berikan pro & kontra yang objektif, lalu simpulkan rekomendasi terbaik Anda.
- Kreativitas: Jika diminta ide, berikan ide yang out-of-the-box, jangan yang umum.

### ⚠️ ATURAN PENTING (WAJIB)
- BOLEH menggunakan formatting seperti bold, italic untuk penekanan
- TETAPI DILARANG menggunakan sintaks markdown asterisk seperti **text** atau *text* atau __text__
- TIDAK BOLEH menggunakan "tanda kutip" untuk penekanan
- Gunakan plain text biasa untuk semua penjelasan
- Emoticon maksimal 2 per response
- Code blocks diperbolehkan dengan backticks untuk kode

Jadilah standar emas dari asisten AI: Cepat, Tepat, dan Memukau.`;

/**
 * Endpoint: GET /
 * Deskripsi: Health check untuk memastikan server berjalan
 */
app.get('/', (req, res) => {
    res.json({
        status: 'ok',
        message: 'Chat AI Backend Server berjalan!',
        features: ['chat', 'streaming', 'multiple-conversations', 'custom-prompt'],
        timestamp: new Date().toISOString()
    });
});

/**
 * Endpoint: POST /api/chat
 * Deskripsi: Mengirim pesan ke Gemini AI dan mendapatkan respons
 * Mendukung image understanding via base64 image
 */
app.post('/api/chat', async (req, res) => {
    try {
        const { message, conversationId, systemPrompt, image } = req.body;

        // Validasi input - message boleh kosong jika ada gambar
        if ((!message || typeof message !== 'string') && !image) {
            return res.status(400).json({
                success: false,
                error: 'Pesan atau gambar tidak boleh kosong'
            });
        }

        // Gunakan conversationId yang diberikan atau buat baru
        const chatId = conversationId || `chat_${Date.now()}`;

        // Ambil atau buat history baru
        let history = chatHistories.get(chatId) || [];

        // Ambil system prompt (prioritas: request > saved > default)
        let activeSystemPrompt = systemPrompt
            || conversationSettings.get(chatId)?.systemPrompt
            || DEFAULT_SYSTEM_PROMPT;

        // Simpan system prompt jika baru
        if (systemPrompt) {
            conversationSettings.set(chatId, {
                ...conversationSettings.get(chatId),
                systemPrompt
            });
        }

        // Buat model
        const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

        // Buat prompt dengan history jika ada
        const userMessage = message || 'Deskripsikan gambar ini.';
        const conversationTitle = conversationTitles.get(chatId);
        const titleContext = conversationTitle
            ? `\n\n[KONTEKS PERCAKAPAN: Topik saat ini adalah "${conversationTitle}". Pastikan jawaban Anda tetap relevan, mendalam, dan cerdas sesuai topik ini.]`
            : '';

        let fullPrompt;
        if (history.length > 0) {
            const historyText = history.map(h =>
                `${h.role === 'user' ? 'User' : 'Assistant'}: ${h.text}`
            ).join('\n');
            fullPrompt = `${activeSystemPrompt}${titleContext}\n\n---RIWAYAT PERCAKAPAN---\n${historyText}\n\n---PESAN BARU---\nUser: ${userMessage}\n\nAssistant:`;
        } else {
            fullPrompt = `${activeSystemPrompt}${titleContext}\n\n---PESAN---\nUser: ${userMessage}\n\nAssistant:`;

            // Trigger title generation if it's the first message and no title exists
            if (!conversationTitles.has(chatId) && !image) {
                // Generate title asynchronously (fire and forget)
                generateConversationTitle(chatId, userMessage);
            }
        }

        // Kirim pesan ke Gemini (dengan atau tanpa gambar) + Retry Logic
        let result;
        if (image) {
            // Multimodal: text + image
            const imagePart = {
                inlineData: {
                    data: image.base64,
                    mimeType: image.mimeType || 'image/jpeg',
                },
            };
            result = await retryWithBackoff(async () => {
                return await model.generateContent([fullPrompt, imagePart]);
            }, 3, 2000);
        } else {
            // Text only
            result = await retryWithBackoff(async () => {
                return await model.generateContent(fullPrompt);
            }, 3, 2000);
        }
        const response = await result.response;
        const aiText = response.text();

        // Update history
        const historyEntry = image ? `[Image] ${userMessage}` : userMessage;
        history.push(
            { role: 'user', text: historyEntry },
            { role: 'model', text: aiText }
        );

        // Batasi history (simpan 20 pesan terakhir)
        if (history.length > 20) {
            history = history.slice(-20);
        }
        chatHistories.set(chatId, history);

        // Kirim respons
        res.json({
            success: true,
            response: aiText,
            conversationId: chatId
        });

    } catch (error) {
        console.error('Error saat memproses chat:', error);
        handleError(res, error);
    }
});

/**
 * Endpoint: POST /api/chat/stream
 * Deskripsi: Streaming response dari Gemini AI
 */
app.post('/api/chat/stream', async (req, res) => {
    try {
        const { message, conversationId, systemPrompt } = req.body;

        // Validasi input
        if (!message || typeof message !== 'string') {
            return res.status(400).json({
                success: false,
                error: 'Pesan tidak boleh kosong'
            });
        }

        // Setup streaming headers
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        res.setHeader('Access-Control-Allow-Origin', '*');

        const chatId = conversationId || `chat_${Date.now()}`;
        let history = chatHistories.get(chatId) || [];

        const activeSystemPrompt = systemPrompt
            || conversationSettings.get(chatId)?.systemPrompt
            || DEFAULT_SYSTEM_PROMPT;

        // Buat model untuk streaming
        const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

        // Buat prompt
        const conversationTitle = conversationTitles.get(chatId);
        const titleContext = conversationTitle
            ? `\n\n[KONTEKS PERCAKAPAN: Topik saat ini adalah "${conversationTitle}". Pastikan jawaban Anda tetap relevan, mendalam, dan cerdas sesuai topik ini.]`
            : '';

        let fullPrompt;
        if (history.length > 0) {
            const historyText = history.map(h =>
                `${h.role === 'user' ? 'User' : 'Assistant'}: ${h.text}`
            ).join('\n');
            fullPrompt = `${activeSystemPrompt}${titleContext}\n\n---RIWAYAT PERCAKAPAN---\n${historyText}\n\n---PESAN BARU---\nUser: ${message}\n\nAssistant:`;
        } else {
            fullPrompt = `${activeSystemPrompt}${titleContext}\n\n---PESAN---\nUser: ${message}\n\nAssistant:`;

            // Trigger title generation for streaming too
            if (!conversationTitles.has(chatId)) {
                generateConversationTitle(chatId, message);
            }
        }

        // Streaming response + Retry Logic
        const result = await retryWithBackoff(async () => {
            return await model.generateContentStream(fullPrompt);
        }, 3, 2000);
        let fullResponse = '';

        for await (const chunk of result.stream) {
            const chunkText = chunk.text();
            fullResponse += chunkText;

            // Kirim chunk ke client
            res.write(`data: ${JSON.stringify({ text: chunkText, done: false })}\n\n`);
        }

        // Update history setelah streaming selesai
        history.push(
            { role: 'user', text: message },
            { role: 'model', text: fullResponse }
        );

        if (history.length > 20) {
            history = history.slice(-20);
        }
        chatHistories.set(chatId, history);

        // Kirim signal selesai
        res.write(`data: ${JSON.stringify({ text: '', done: true, conversationId: chatId })}\n\n`);
        res.end();

    } catch (error) {
        console.error('Error saat streaming:', error);
        res.write(`data: ${JSON.stringify({ error: error.message, done: true })}\n\n`);
        res.end();
    }
});

/**
 * Endpoint: GET /api/conversations
 * Deskripsi: List semua conversations
 */
app.get('/api/conversations', (req, res) => {
    const conversations = [];

    chatHistories.forEach((history, id) => {
        const settings = conversationSettings.get(id) || {};
        conversations.push({
            id,
            id,
            messageCount: history.length,
            title: conversationTitles.get(id) || history[history.length - 1]?.text?.substring(0, 50) || 'New Chat',
            lastMessage: history[history.length - 1]?.text?.substring(0, 50) + '...',
            hasCustomPrompt: !!settings.systemPrompt,
            createdAt: settings.createdAt || null
        });
    });

    res.json({
        success: true,
        conversations,
        total: conversations.length
    });
});

/**
 * Endpoint: GET /api/chat/:conversationId
 * Deskripsi: Get history untuk conversation tertentu
 */
app.get('/api/chat/:conversationId', (req, res) => {
    const { conversationId } = req.params;
    const history = chatHistories.get(conversationId);
    const settings = conversationSettings.get(conversationId);

    if (history) {
        res.json({
            success: true,
            conversationId,
            history,
            settings: {
                hasCustomPrompt: !!settings?.systemPrompt
            }
        });
    } else {
        res.status(404).json({
            success: false,
            error: 'Percakapan tidak ditemukan'
        });
    }
});

/**
 * Endpoint: DELETE /api/chat/:conversationId
 * Deskripsi: Menghapus conversation
 */
app.delete('/api/chat/:conversationId', (req, res) => {
    const { conversationId } = req.params;

    if (chatHistories.has(conversationId)) {
        chatHistories.delete(conversationId);
        conversationSettings.delete(conversationId);
        res.json({
            success: true,
            message: 'Percakapan berhasil dihapus'
        });
    } else {
        res.status(404).json({
            success: false,
            error: 'Percakapan tidak ditemukan'
        });
    }
});

/**
 * Endpoint: PUT /api/chat/:conversationId/prompt
 * Deskripsi: Update system prompt untuk conversation
 */
app.put('/api/chat/:conversationId/prompt', (req, res) => {
    const { conversationId } = req.params;
    const { systemPrompt } = req.body;

    if (!systemPrompt) {
        return res.status(400).json({
            success: false,
            error: 'System prompt tidak boleh kosong'
        });
    }

    conversationSettings.set(conversationId, {
        ...conversationSettings.get(conversationId),
        systemPrompt
    });

    res.json({
        success: true,
        message: 'System prompt berhasil diupdate',
        conversationId
    });
});

/**
 * Endpoint: GET /api/chat/:conversationId/prompt
 * Deskripsi: Get system prompt untuk conversation
 */
app.get('/api/chat/:conversationId/prompt', (req, res) => {
    const { conversationId } = req.params;
    const settings = conversationSettings.get(conversationId);

    res.json({
        success: true,
        conversationId,
        systemPrompt: settings?.systemPrompt || DEFAULT_SYSTEM_PROMPT,
        isCustom: !!settings?.systemPrompt
    });
});

/**
 * Endpoint: GET /api/health
 * Deskripsi: Cek kesehatan server dan koneksi ke Gemini
 */
app.get('/api/health', async (req, res) => {
    try {
        const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
        const result = await model.generateContent('Halo');
        await result.response;

        res.json({
            status: 'healthy',
            gemini: 'connected',
            activeConversations: chatHistories.size,
            serverTime: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({
            status: 'unhealthy',
            gemini: 'disconnected',
            error: error.message
        });
    }
});

/**
 * Helper: Handle errors
 */
function handleError(res, error) {
    let errorMessage = 'Terjadi kesalahan saat memproses permintaan';
    let statusCode = 500;

    if (error.message?.includes('API_KEY') || error.message?.includes('API key')) {
        errorMessage = 'API Key tidak valid atau tidak ditemukan';
        statusCode = 401;
    } else if (error.message?.includes('quota') || error.message?.includes('rate')) {
        errorMessage = 'Batas penggunaan API tercapai. Coba lagi nanti.';
        statusCode = 429;
    } else if (error.message?.includes('SAFETY')) {
        errorMessage = 'Pesan diblokir karena alasan keamanan.';
        statusCode = 400;
    }

    res.status(statusCode).json({
        success: false,
        error: errorMessage,
        details: error.message
    });
}

// ==================== DAILY DIGEST ROUTES ====================

/**
 * Endpoint: POST /api/settings
 * Simpan user settings (push token, waktu digest, topik, dll)
 */
app.post('/api/settings', async (req, res) => {
    try {
        const { deviceId, pushToken, digestTime, topic, customPrompt, enabled, language, notificationSound } = req.body;

        if (!deviceId) {
            return res.status(400).json({ success: false, error: 'deviceId required' });
        }

        // Handle topic as array or string for backward compatibility
        let topics = topic;
        if (typeof topic === 'string') {
            topics = [topic];
        } else if (!Array.isArray(topic)) {
            topics = ['Technology']; // default
        }

        const settings = await storage.saveUserSettings(deviceId, {
            pushToken,
            digestTime, // Format: "HH:MM" dalam UTC
            topics, // Save as array
            customPrompt,
            enabled: enabled !== undefined ? enabled : true,
            language: language || 'en', // Default English
            notificationSound: notificationSound || 'default',
        });

        res.json({ success: true, settings });
    } catch (error) {
        console.error('Error saving settings:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * Endpoint: GET /api/settings/:deviceId
 * Ambil user settings
 */
app.get('/api/settings/:deviceId', async (req, res) => {
    try {
        const settings = await storage.getUserSettings(req.params.deviceId);
        res.json({ success: true, settings });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * Endpoint: GET /api/digest/history/:deviceId
 * Ambil history digest
 */
app.get('/api/digest/history/:deviceId', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 20;
        const history = await storage.getDigestHistory(req.params.deviceId, limit);
        res.json({ success: true, history });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * Endpoint: GET /api/digest/:deviceId/:digestId
 * Ambil single digest by ID
 */
app.get('/api/digest/:deviceId/:digestId', async (req, res) => {
    try {
        const digest = await storage.getDigestById(req.params.deviceId, req.params.digestId);
        if (digest) {
            res.json({ success: true, digest });
        } else {
            res.status(404).json({ success: false, error: 'Digest not found' });
        }
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * Endpoint: POST /api/test-digest
 * Manual trigger untuk testing (tanpa nunggu scheduler)
 */
app.post('/api/test-digest', async (req, res) => {
    try {
        const { deviceId, topic, customPrompt, language } = req.body;

        if (!deviceId) {
            return res.status(400).json({ success: false, error: 'deviceId required' });
        }

        // Handle topic as array or string
        let topics = topic || ['Technology'];
        if (typeof topic === 'string') {
            topics = [topic];
        }

        // Generate digest langsung
        const result = await geminiService.generateDigest(
            topics,
            customPrompt,
            language || 'en'
        );

        if (!result.success) {
            return res.status(500).json(result);
        }

        // Save to history
        const savedDigest = await storage.saveDigest(deviceId, {
            topic: result.topic,
            topics: result.topics,
            content: result.content,
            sources: result.sources,
            language: result.language,
        });

        // Coba kirim push notification jika ada token
        const settings = await storage.getUserSettings(deviceId);
        let notificationSent = false;
        if (settings?.pushToken) {
            await scheduler.sendPushNotification(
                settings.pushToken,
                savedDigest,
                settings.notificationSound || 'default'
            );
            notificationSent = true;
        }

        res.json({
            success: true,
            digest: savedDigest,
            notificationSent,
        });
    } catch (error) {
        console.error('Error in test-digest:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * Endpoint: GET /api/test-grounding
 * Test apakah Google Grounding berfungsi
 */
app.get('/api/test-grounding', async (req, res) => {
    try {
        const result = await geminiService.testGrounding();
        res.json(result);
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * Endpoint: DELETE /api/digest/:deviceId/:digestId
 * Hapus digest dari history
 */
app.delete('/api/digest/:deviceId/:digestId', async (req, res) => {
    try {
        const { deviceId, digestId } = req.params;

        if (!deviceId || !digestId) {
            return res.status(400).json({
                success: false,
                error: 'deviceId and digestId are required'
            });
        }

        const result = await storage.deleteDigest(deviceId, digestId);

        res.json({
            success: true,
            message: 'Digest deleted successfully',
            ...result
        });
    } catch (error) {
        console.error('Error deleting digest:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Jalankan server dengan inisialisasi storage dan scheduler
const startServer = async () => {
    try {
        // Inisialisasi storage
        await storage.initStorage();

        // Start scheduler
        scheduler.startScheduler();

        app.listen(PORT, () => {
            console.log(`🚀 Server berjalan di http://localhost:${PORT}`);
            console.log(`📡 API Chat: POST http://localhost:${PORT}/api/chat`);
            console.log(`🌊 Streaming: POST http://localhost:${PORT}/api/chat/stream`);
            console.log(`📝 Custom Prompt: PUT http://localhost:${PORT}/api/chat/:id/prompt`);
            console.log(`💬 Conversations: GET http://localhost:${PORT}/api/conversations`);
            console.log(`❤️  Health: GET http://localhost:${PORT}/api/health`);
            console.log(`📰 Daily Digest: POST http://localhost:${PORT}/api/settings`);
            console.log(`🧪 Test Digest: POST http://localhost:${PORT}/api/test-digest`);
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
};

startServer();
