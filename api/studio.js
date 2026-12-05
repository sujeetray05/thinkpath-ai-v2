import { runStudioTurn } from '../lib/studio.js';

export default async function studioHandler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const message = String(body.message || '').trim();
  if (!message) {
    res.status(400).json({ error: 'Please enter a question or message for Tiko.' });
    return;
  }

  try {
    const result = await runStudioTurn({
      message,
      language: body.language || 'English',
      history: Array.isArray(body.history) ? body.history : [],
    });
    res.status(200).json({
      ...result,
      isFallback: false,
    });
  } catch (err) {
    res.status(200).json({
      reply:
        "I'm having trouble reaching the AI provider right now. Try asking about Binary Search concepts, or switch to the Guided Classroom to practice!",
      teachingMode: 'fallback',
      codeExample: null,
      whiteboard: null,
      isFallback: true,
      error: err.message,
    });
  }
}
