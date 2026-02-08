/**
 * API Service untuk berkomunikasi dengan Backend Chat AI
 * 
 * Fitur:
 * - Send message (normal & streaming)
 * - Custom system prompt
 * - Multiple conversations
 * - Error handling
 */

import { Platform } from 'react-native';
import Constants from 'expo-constants';

// Fungsi untuk mendapatkan BASE_URL secara dinamis
const getBaseUrl = () => {
    if (Platform.OS === 'web') return 'http://localhost:3000';

    // Coba ambil IP dari host Expo (untuk physical device)
    const debuggerHost = Constants.expoConfig?.hostUri || Constants.manifest?.debuggerHost;

    if (debuggerHost) {
        const ip = debuggerHost.split(':')[0];
        return `http://${ip}:3000`;
    }

    // Fallback untuk emulator
    return Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
};

const BASE_URL = getBaseUrl();

/**
 * Mengirim pesan ke AI dan mendapatkan respons
 * @param {string} message - Pesan dari user
 * @param {string} conversationId - ID percakapan (opsional)
 * @param {string} systemPrompt - Custom system prompt (opsional)
 */
export const sendMessageToAI = async (message, conversationId = null, systemPrompt = null) => {
    try {
        const body = { message };
        if (conversationId) body.conversationId = conversationId;
        if (systemPrompt) body.systemPrompt = systemPrompt;

        const response = await fetch(`${BASE_URL}/api/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Server error occurred');
        }

        return {
            success: true,
            response: data.response,
            conversationId: data.conversationId,
        };
    } catch (error) {
        console.error('Error sending message:', error);
        return {
            success: false,
            error: error.message === 'Network request failed'
                ? 'Unable to connect to server. Ensure backend is running.'
                : error.message,
        };
    }
};

/**
 * Mengirim pesan dengan gambar ke AI (Image Understanding)
 * @param {string} message - Pesan dari user
 * @param {object} image - Object gambar dari expo-image-picker { uri, base64, mimeType }
 * @param {string} conversationId - ID percakapan (opsional)
 */
export const sendMessageWithImage = async (message, image, conversationId = null) => {
    try {
        const body = {
            message,
            image: {
                base64: image.base64,
                mimeType: image.mimeType || 'image/jpeg',
            }
        };
        if (conversationId) body.conversationId = conversationId;

        const response = await fetch(`${BASE_URL}/api/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Server error occurred');
        }

        return {
            success: true,
            response: data.response,
            conversationId: data.conversationId,
        };
    } catch (error) {
        console.error('Error sending image:', error);
        return {
            success: false,
            error: error.message === 'Network request failed'
                ? 'Unable to connect to server. Ensure backend is running.'
                : error.message,
        };
    }
};

/**
 * Mengirim pesan dengan streaming response
 * @param {string} message - Pesan dari user
 * @param {string} conversationId - ID percakapan (opsional)
 * @param {function} onChunk - Callback untuk setiap chunk teks
 * @param {function} onComplete - Callback saat streaming selesai
 * @param {string} systemPrompt - Custom system prompt (opsional)
 */
export const sendMessageWithStreaming = async (
    message,
    conversationId = null,
    onChunk,
    onComplete,
    systemPrompt = null
) => {
    try {
        const body = { message };
        if (conversationId) body.conversationId = conversationId;
        if (systemPrompt) body.systemPrompt = systemPrompt;

        const response = await fetch(`${BASE_URL}/api/chat/stream`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Streaming failed');
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let finalConversationId = conversationId;
        let fullText = ''; // Accumulate full response text

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value);
            const lines = chunk.split('\n').filter(line => line.startsWith('data: '));

            for (const line of lines) {
                try {
                    const data = JSON.parse(line.replace('data: ', ''));

                    if (data.error) {
                        throw new Error(data.error);
                    }

                    if (data.text && onChunk) {
                        fullText += data.text; // Accumulate text
                        onChunk(data.text);
                    }

                    if (data.done && data.conversationId) {
                        finalConversationId = data.conversationId;
                    }
                } catch (e) {
                    // Skip invalid JSON
                }
            }
        }

        if (onComplete) {
            onComplete(fullText, finalConversationId); // Pass fullText AND conversationId
        }

        return { success: true, conversationId: finalConversationId };
    } catch (error) {
        console.error('Error streaming:', error);
        if (onComplete) onComplete('', null);
        return { success: false, error: error.message };
    }
};

/**
 * Update custom system prompt untuk conversation
 */
export const updateSystemPrompt = async (conversationId, systemPrompt) => {
    try {
        const response = await fetch(`${BASE_URL}/api/chat/${conversationId}/prompt`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ systemPrompt }),
        });

        const data = await response.json();
        return { success: response.ok, ...data };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

/**
 * Get system prompt untuk conversation
 */
export const getSystemPrompt = async (conversationId) => {
    try {
        const response = await fetch(`${BASE_URL}/api/chat/${conversationId}/prompt`);
        const data = await response.json();
        return { success: response.ok, ...data };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

/**
 * Get semua conversations
 */
export const getConversations = async () => {
    try {
        const response = await fetch(`${BASE_URL}/api/conversations`);
        const data = await response.json();
        return { success: response.ok, ...data };
    } catch (error) {
        return { success: false, error: error.message, conversations: [] };
    }
};

/**
 * Get history untuk conversation tertentu
 */
export const getConversationHistory = async (conversationId) => {
    try {
        const response = await fetch(`${BASE_URL}/api/chat/${conversationId}`);
        const data = await response.json();
        return { success: response.ok, ...data };
    } catch (error) {
        return { success: false, error: error.message || 'Conversation not found' };
    }
};

/**
 * Hapus conversation
 */
export const deleteConversation = async (conversationId) => {
    try {
        const response = await fetch(`${BASE_URL}/api/chat/${conversationId}`, {
            method: 'DELETE',
        });
        const data = await response.json();
        return { success: response.ok, ...data };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

/**
 * Cek kesehatan server
 */
export const checkServerHealth = async () => {
    try {
        const response = await fetch(`${BASE_URL}/api/health`);
        const data = await response.json();
        return {
            healthy: data.status === 'healthy',
            geminiConnected: data.gemini === 'connected',
            activeConversations: data.activeConversations || 0,
        };
    } catch (error) {
        return { healthy: false, error: 'Server unreachable' };
    }
};

// ==================== DAILY DIGEST API ====================

/**
 * Simpan pengaturan Daily Digest
 * @param {object} settings - { deviceId, pushToken, digestTime, topic, customPrompt, enabled }
 */
export const saveDigestSettings = async (settings) => {
    try {
        const response = await fetch(`${BASE_URL}/api/settings`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(settings),
        });
        const data = await response.json();
        return { success: response.ok, ...data };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

/**
 * Ambil pengaturan Daily Digest
 * @param {string} deviceId
 */
export const getDigestSettings = async (deviceId) => {
    try {
        const response = await fetch(`${BASE_URL}/api/settings/${deviceId}`);
        const data = await response.json();
        return { success: response.ok, ...data };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

/**
 * Test generate digest (manual trigger)
 * @param {object} params - { deviceId, topic, customPrompt }
 */
export const testDigest = async (params) => {
    try {
        const response = await fetch(`${BASE_URL}/api/test-digest`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(params),
        });
        const data = await response.json();
        return { success: response.ok, ...data };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

/**
 * Ambil history digest
 * @param {string} deviceId
 * @param {number} limit
 */
export const getDigestHistory = async (deviceId, limit = 20) => {
    try {
        const response = await fetch(`${BASE_URL}/api/digest/history/${deviceId}?limit=${limit}`);
        const data = await response.json();
        return { success: response.ok, ...data };
    } catch (error) {
        return { success: false, error: error.message, history: [] };
    }
};

/**
 * Test Google Grounding
 */
export const testGrounding = async () => {
    try {
        const response = await fetch(`${BASE_URL}/api/test-grounding`);
        const data = await response.json();
        return data;
    } catch (error) {
        return { success: false, error: error.message };
    }
};

/**
 * Delete a digest from history
 * @param {string} deviceId - Device ID
 * @param {string} digestId - Digest ID to delete
 */
export const deleteDigest = async (deviceId, digestId) => {
    try {
        const response = await fetch(`${BASE_URL}/api/digest/${deviceId}/${digestId}`, {
            method: 'DELETE',
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Failed to delete digest');
        }

        return {
            success: true,
            message: data.message,
        };
    } catch (error) {
        console.error('Error deleting digest:', error);
        return {
            success: false,
            error: error.message === 'Network request failed'
                ? 'Unable to connect to server'
                : error.message,
        };
    }
};

export default {
    sendMessageToAI,
    sendMessageWithStreaming,
    updateSystemPrompt,
    getSystemPrompt,
    getConversations,
    getConversationHistory,
    deleteConversation,
    checkServerHealth,
    saveDigestSettings,
    getDigestSettings,
    testDigest,
    getDigestHistory,
    testGrounding,
    deleteDigest,
    BASE_URL,
};
