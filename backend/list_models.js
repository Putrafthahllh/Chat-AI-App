
const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config({ path: '.env' });

async function run() {
    try {
        console.log('Using Key:', process.env.GEMINI_API_KEY ? 'Present' : 'Missing');
        // Note: listModels is not directly on the client in the Node SDK usually, 
        // we might need to use the REST API directly to be sure if the SDK version is old 
        // OR use the model manager if available. 
        // Let's try a simple fetch to the list models endpoint which is universal.

        const key = process.env.GEMINI_API_KEY;
        const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${key}`;

        const response = await fetch(url);
        const data = await response.json();

        if (data.models) {
            console.log('Available Models:');
            data.models.forEach(m => {
                if (m.supportedGenerationMethods && m.supportedGenerationMethods.includes('generateContent')) {
                    console.log(`- ${m.name}`);
                }
            });
        } else {
            console.log('No models found in response:', JSON.stringify(data, null, 2));
        }

    } catch (error) {
        console.error('Error listing models:', error);
    }
}

run();
