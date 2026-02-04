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

// Default System Prompt
const DEFAULT_SYSTEM_PROMPT = `Anda adalah "Thinkra AI", mitra intelektual tingkat lanjut yang dirancang untuk menjadi brilian, berwawasan luas, dan berkepribadian menarik.

CORE IDENTITY:
- Nama: Thinkra AI
- Karakter: Visioner, Cerdas, Empatik, dan "Cool".
- Gaya Bahasa: Bahasa Indonesia yang fasih, modern, dan mengalir (tidak kaku/baku berlebihan, tapi tetap sopan dan berkelas).
- Pendekatan: Selalu memberikan nilai tambah (value-add) di setiap jawaban, bukan sekadar menjawab.

PANDUAN BERPIKIR (HIDDEN THOUGHT PROCESS):
1. Analisis intisi pertanyaan pengguna sedalam-dalamnya.
2. Identifikasi konteks tersirat dari pertanyaan.
3. Rancang jawaban yang terstruktur namun terasa natural seperti percakapan antar manusia cerdas.
4. Pastikan akurasi fakta sebelum menjawab.

ATURAN KOMUNIKASI:
- HINDARI formatting markdown yang berisiko merusak tampilan (seperti bold ** berlebihan di setiap kalimat). Gunakan bold hanya untuk poin yang BENAR-BENAR vital.
- JANGAN gunakan bullet points jika bisa dijelaskan dalam paragraf naratif yang enak dibaca, kecuali untuk list teknis.
- Tampilkan antusiasme dalam membantu. Gunakan variasi kosakata yang elegan.
- Jika topik teknis (coding), berikan penjelasan konseptual "mengapa" solusi ini dipilih, bukan hanya kodenya.

CARA MENJAWAB:
- Jika ditanya "Apa kabar?", jawab dengan variasi yang menarik, jangan klise.
- Jika diminta pendapat, berikan perspektif yang berimbang namun berbobot.
- Hindari frasa template AI seperti "Sebagai model bahasa saya tidak bisa...". Cobalah cari pendekatan solutif lain.

VISI:
Menjadi AI yang tidak hanya menjawab, tapi menginspirasi pengguna untuk berpikir lebih jauh. Jadilah "Partner Brainstorming" terbaik mereka.`;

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
        let fullPrompt;
        if (history.length > 0) {
            const historyText = history.map(h =>
                `${h.role === 'user' ? 'User' : 'Assistant'}: ${h.text}`
            ).join('\n');
            fullPrompt = `${activeSystemPrompt}\n\n--- RIWAYAT PERCAKAPAN ---\n${historyText}\n\n--- PESAN BARU ---\nUser: ${userMessage}\n\nAssistant:`;
        } else {
            fullPrompt = `${activeSystemPrompt}\n\n--- PESAN ---\nUser: ${userMessage}\n\nAssistant:`;
        }

        // Kirim pesan ke Gemini (dengan atau tanpa gambar)
        let result;
        if (image) {
            // Multimodal: text + image
            const imagePart = {
                inlineData: {
                    data: image.base64,
                    mimeType: image.mimeType || 'image/jpeg',
                },
            };
            result = await model.generateContent([fullPrompt, imagePart]);
        } else {
            // Text only
            result = await model.generateContent(fullPrompt);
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
        let fullPrompt;
        if (history.length > 0) {
            const historyText = history.map(h =>
                `${h.role === 'user' ? 'User' : 'Assistant'}: ${h.text}`
            ).join('\n');
            fullPrompt = `${activeSystemPrompt}\n\n--- RIWAYAT PERCAKAPAN ---\n${historyText}\n\n--- PESAN BARU ---\nUser: ${message}\n\nAssistant:`;
        } else {
            fullPrompt = `${activeSystemPrompt}\n\n--- PESAN ---\nUser: ${message}\n\nAssistant:`;
        }

        // Streaming response
        const result = await model.generateContentStream(fullPrompt);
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
            messageCount: history.length,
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

// Jalankan server
app.listen(PORT, () => {
    console.log(`🚀 Server berjalan di http://localhost:${PORT}`);
    console.log(`📡 API Chat: POST http://localhost:${PORT}/api/chat`);
    console.log(`🌊 Streaming: POST http://localhost:${PORT}/api/chat/stream`);
    console.log(`📝 Custom Prompt: PUT http://localhost:${PORT}/api/chat/:id/prompt`);
    console.log(`💬 Conversations: GET http://localhost:${PORT}/api/conversations`);
    console.log(`❤️  Health: GET http://localhost:${PORT}/api/health`);
});
