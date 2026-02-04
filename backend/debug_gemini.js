
const { GoogleGenerativeAI } = require('@google/generative-ai');
const fs = require('fs');
require('dotenv').config({ path: '.env' });

async function run() {
    try {
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        // Try gemini-pro as fallback
        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
        console.log('Sending request with gemini-1.5-flash...');
        const result = await model.generateContent('Hello');
        const response = await result.response;
        console.log('Response:', response.text());
        fs.writeFileSync('error_log.txt', 'Success!');
    } catch (error) {
        const log = `Error Name: ${error.name}\nError Message: ${error.message}\nError Response: ${JSON.stringify(error.response || {}, null, 2)}`;
        fs.writeFileSync('error_log.txt', log);
        console.error('Error logged to error_log.txt');
    }
}

run();
