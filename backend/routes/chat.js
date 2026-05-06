const express = require('express');
const Groq = require('groq-sdk');

const router = express.Router();
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// Health check
router.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Chat proxy — streams Groq response back to client via SSE
router.post('/chat', async (req, res) => {
  try {
    const { model: requestedModel, messages, temperature, max_tokens } = req.body;

    let modelId = requestedModel || 'llama-3.3-70b-versatile';

    // Reject unsupported model prefixes
    if (modelId.startsWith('gemini') || modelId.startsWith('models/gemini')) {
      modelId = 'llama-3.3-70b-versatile';
    }

    console.log(`[Chat] model: ${requestedModel} → using: ${modelId}`);

    // SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const chatCompletion = await groq.chat.completions.create({
      messages,
      model: modelId,
      temperature: temperature || 0.85,
      max_tokens: max_tokens || 1500,
      stream: true,
    });

    for await (const chunk of chatCompletion) {
      res.write(`data: ${JSON.stringify(chunk)}\n\n`);
    }

    res.write(`data: [DONE]\n\n`);
    res.end();

  } catch (err) {
    console.error('[Chat] Error:', err.message);

    // If headers already sent, write error as SSE event
    if (res.headersSent) {
      res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`);
      res.write(`data: [DONE]\n\n`);
      res.end();
    } else {
      res.status(500).json({ error: err.message });
    }
  }
});

module.exports = router;
