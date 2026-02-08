/**
 * Gemini Service - Menggunakan @google/genai dengan Google Grounding
 * Untuk generate digest berita real-time
 */

const { GoogleGenAI } = require('@google/genai');

// Inisialisasi client
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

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
 * Generate digest berita dengan Google Grounding
 * @param {string|string[]} topic - Topik berita (Teknologi, Bisnis, Olahraga, dll) atau array topik
 * @param {string} customPrompt - Custom prompt dari user (opsional)
 * @param {string} language - Bahasa untuk digest (default: 'en')
 * @returns {object} - { content, sources }
 */
const generateDigest = async (topic, customPrompt = null, language = 'en') => {
    try {
        // Handle multiple topics (array) or single topic (string)
        const topics = Array.isArray(topic) ? topic : [topic];
        const topicString = topics.join(', ');

        // Buat prompt
        let prompt;
        if (customPrompt) {
            prompt = customPrompt;
        } else {
            // Language-specific instructions
            const languageInstructions = {
                'id': 'Anda adalah kurator berita profesional tingkat ahli dengan kemampuan analisis mendalam',
                'en': 'You are an expert professional news curator with deep analytical capabilities',
                'es': 'Eres un curador de noticias profesional experto con capacidades analíticas profundas',
                'fr': 'Vous êtes un curateur de nouvelles professionnel expert avec des capacités analytiques approfondies',
                'de': 'Sie sind ein professioneller Nachrichtenkurator mit tiefgreifenden analytischen Fähigkeiten',
                'ja': 'あなたは深い分析能力を持つ専門のニュースキュレーターです',
                'ko': '당신은 깊은 분석 능력을 갖춘 전문 뉴스 큐레이터입니다',
            };

            const languageInstruction = languageInstructions[language] || languageInstructions['en'];

            if (topics.length > 1) {
                // Multiple topics - create comprehensive digest
                prompt = `${languageInstruction}. Create a comprehensive daily digest covering: ${topicString}.

CRITICAL INSTRUCTIONS:
- Use PLAIN TEXT formatting, NO markdown bold (**) or special formatting
- Search for the LATEST and MOST RELEVANT news from the past 24 hours
- Provide ACTIONABLE insights and analysis, not just summaries
- Include REAL sources and data when available
- Focus on IMPACT and WHY it matters to readers

FORMAT:
1. Executive Summary
   Present a brief overview connecting all topics and highlighting the most critical developments

${topics.map((t, i) => `
${i + 2}. ${t.toUpperCase()}
   • Top Story: [Headline with context]
   • Analysis: What happened, why it matters, and potential impact
   • Key Developments:
     - Important point 1
     - Important point 2
     - Important point 3
   • Looking Ahead: What to watch for next`).join('')}

${topics.length + 2}. Strategic Insights
   • Cross-topic connections and trends
   • What this means for the bigger picture
   • Opportunities or risks to be aware of

QUALITY STANDARDS:
- Be specific with numbers, names, and facts
- Explain technical terms in simple language
- Focus on newsworthy, verified information
- Avoid speculation unless clearly labeled
${language !== 'en' ? `\n\nCRITICAL: Respond ENTIRELY in the language code: ${language}. All content, headlines, and analysis must be in ${language}.` : ''}`;
            } else {
                // Single topic - deep dive format
                prompt = `${languageInstruction}. Create an expert-level daily digest on: ${topics[0]}.

CRITICAL INSTRUCTIONS:
- Use PLAIN TEXT formatting, NO markdown bold (**) or special formatting
- Find the MOST SIGNIFICANT news from the past 24 hours
- Provide DEEP ANALYSIS and context
- Include REAL data, statistics, and sources
- Explain WHY this matters and WHAT comes next

FORMAT:
1. Headline News
   The single most important development in ${topics[0]} today

2. In-Depth Analysis
   • What happened: Detailed context and background
   • Why it matters: Impact on industry, economy, or society
   • Key players: Who's involved and their motivations
   • Numbers & facts: Concrete data and statistics

3. Related Developments
   • Important story 2 with brief analysis
   • Important story 3 with brief analysis
   • Important story 4 with brief analysis

4. Expert Perspective
   • What the trends indicate
   • Potential implications and consequences
   • What to watch for in coming days

5. Bottom Line
   Quick takeaway for busy readers - why should they care?

QUALITY STANDARDS:
- Prioritize quality over quantity
- Use specific examples and concrete evidence
- Explain jargon and technical concepts
- Focus on verified, credible information
${language !== 'en' ? `\n\nCRITICAL: Respond ENTIRELY in the language code: ${language}. All content must be in ${language}.` : ''}`;
            }
        }

        console.log(`🔍 Generating digest for topic(s): ${topicString} (language: ${language})`);

        // Panggil Gemini dengan Google Grounding + Retry Logic
        const response = await retryWithBackoff(async () => {
            return await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: prompt,
                config: {
                    tools: [{ googleSearch: {} }] // Google Grounding!
                }
            });
        }, 3, 2000); // 3 retries, start with 2 second delay

        // Extract response text
        const content = response.text || response.candidates?.[0]?.content?.parts?.[0]?.text || '';

        // Extract grounding sources jika ada
        let sources = [];
        if (response.candidates?.[0]?.groundingMetadata?.groundingChunks) {
            sources = response.candidates[0].groundingMetadata.groundingChunks.map(chunk => ({
                title: chunk.web?.title || 'Unknown',
                uri: chunk.web?.uri || '',
            }));
        }

        console.log(`✅ Digest generated successfully. Topics: ${topicString}, Sources: ${sources.length}`);

        return {
            success: true,
            content,
            sources,
            topic: topicString, // Return as string for display
            topics: topics, // Return as array for reference
            language,
            generatedAt: new Date().toISOString(),
        };

    } catch (error) {
        console.error('❌ Error generating digest:', error);
        return {
            success: false,
            error: error.message,
            topic: Array.isArray(topic) ? topic.join(', ') : topic,
        };
    }
};

/**
 * Test koneksi Gemini dengan Grounding
 */
const testGrounding = async () => {
    try {
        const response = await retryWithBackoff(async () => {
            return await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: 'Apa berita teknologi terbaru hari ini? Berikan 1 headline saja.',
                config: {
                    tools: [{ googleSearch: {} }]
                }
            });
        }, 3, 2000);

        return {
            success: true,
            message: 'Grounding connection OK',
            sample: response.text?.substring(0, 200) || 'No response',
        };
    } catch (error) {
        return {
            success: false,
            error: error.message,
        };
    }
};

module.exports = {
    generateDigest,
    testGrounding,
};
