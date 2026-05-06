const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const Groq = require('groq-sdk');
require('dotenv').config();

const LOG_FILE = path.join(__dirname, 'server_log.txt');

function logToFile(message) {
    const timestamp = new Date().toISOString();
    const formattedMessage = `[${timestamp}] ${message}\n`;
    console.log(message);
    fs.appendFileSync(LOG_FILE, formattedMessage);
}

// Ensure fresh log
fs.writeFileSync(LOG_FILE, `--- Server Start Attempt: ${new Date().toISOString()} ---\n`);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Serve static files from current directory
app.use(express.static(__dirname));

// Initialize Groq Client
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// Diagnostic: List available models on startup using SDK
(async () => {
    try {
        logToFile('[Startup] Fetching available Groq models...');
        // Note: Groq SDK returns a standard list object
        const models = await groq.models.list();

        if (models && models.data) {
            logToFile('[Startup] Success: Found models.');
            // Only log summary to file to avoid bloating
            logToFile(`[Startup] Models Count: ${models.data.length}`);
        } else {
            logToFile('[Startup] No models found or API error.');
        }
    } catch (err) {
        logToFile(`[Startup] Failed to list models: ${err.message}`);
    }
})();

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// Proxy endpoint for Groq API
app.post('/api/chat', async (req, res) => {
    try {
        const { model: requestedModel, messages, stream, temperature, max_tokens } = req.body;

        let modelId = requestedModel || "llama-3.3-70b-versatile";

        // Quick validation: avoid forwarding old/non-existent Gemini models to Groq
        if (modelId.startsWith('gemini') || modelId.startsWith('models/gemini')) {
            modelId = "llama-3.3-70b-versatile";
        }

        console.log(`[Proxy] Request for model: ${requestedModel} -> Using: ${modelId}`);

        // Set headers for SSE streaming
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');

        try {
            logToFile(`[Proxy] Creating chat completion for model: ${modelId}`);
            const chatCompletion = await groq.chat.completions.create({
                messages: messages,
                model: modelId,
                temperature: temperature || 0.85,
                max_tokens: max_tokens || 1500,
                stream: true,
            });

            for await (const chunk of chatCompletion) {
                // Forward the chunk as-is since Groq follows OpenAI format
                res.write(`data: ${JSON.stringify(chunk)}\n\n`);
            }
            res.write(`data: [DONE]\n\n`);
            res.end();

        } catch (apiError) {
            console.error('[Proxy] Groq API Error during stream:', apiError);
            res.write(`data: ${JSON.stringify({ error: "Groq API Error: " + apiError.message })}\n\n`);
            res.write(`data: [DONE]\n\n`);
            res.end();
        }

    } catch (error) {
        console.error('Server Error:', error);
        res.status(500).json({ error: error.message });
    }
});

const server = app.listen(PORT, '127.0.0.1', () => {
    logToFile(`SERVER READY on http://127.0.0.1:${PORT}`);
});

server.on('error', (e) => {
    logToFile(`SERVER ERROR: ${e.message}`);
    if (e.code === 'EADDRINUSE') {
        logToFile(`Port ${PORT} is already in use.`);
    }
});
