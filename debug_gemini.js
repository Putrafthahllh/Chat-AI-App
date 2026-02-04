
const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config({ path: 'backend/.env' });

async function run() {
    try {
        console.log('Using Key:', process.env.GEMINI_API_KEY ? 'Yes' : 'No');
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
        console.log('Sending request...');
        const result = await model.generateContent('Hello');
        const response = await result.response;
        console.log('Response:', response.text());
    } catch (error) {
        console.error('Error Name:', error.name);
        console.error('Error Message:', error.message);
        if (error.response) {
            console.error('Error Response:', JSON.stringify(error.response, null, 2));
        }
    }
}

run();
