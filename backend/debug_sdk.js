require('dotenv').config();
const { GoogleGenAI } = require('@google/genai');

console.log('Package loaded.');
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function test() {
    try {
        console.log('Sending request...');
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: "Hello"
        });

        console.log('--- RESPONSE DEBUG ---');
        console.log('Type of response.text:', typeof response.text);
        if (typeof response.text === 'function') {
            console.log('response.text() result:', response.text());
        } else {
            console.log('response.text value:', response.text);
        }

        console.log('Candidates length:', response.candidates ? response.candidates.length : 'undefined');
        if (response.candidates && response.candidates[0]) {
            console.log('First candidate content:', JSON.stringify(response.candidates[0].content, null, 2));
        }
    } catch (error) {
        console.error('ERROR:', error);
    }
}

test();
