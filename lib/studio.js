import { callWithFailover } from './model.js';
import { buildValidatedWhiteboard, SUPPORTED_VISUAL_TYPES } from './whiteboardEngine.js';

const STUDIO_SCHEMA = {
  type: 'OBJECT',
  required: ['reply', 'teachingMode'],
  properties: {
    reply: { type: 'STRING' },
    teachingMode: { type: 'STRING' },
    codeExample: { type: 'STRING', nullable: true },
    visualRequest: {
      type: 'OBJECT',
      nullable: true,
      properties: {
        visualType: { type: 'STRING', enum: SUPPORTED_VISUAL_TYPES },
        title: { type: 'STRING' },
        array: { type: 'ARRAY', items: { type: 'NUMBER' } },
        target: { type: 'NUMBER', nullable: true },
      },
    },
  },
};

function isValidStudioResponse(parsed) {
  return parsed && typeof parsed.reply === 'string' && parsed.reply.trim().length > 0;
}

export async function runStudioTurn({ message, language = 'English', history = [] }) {
  const recentHistory = Array.isArray(history)
    ? history
        .slice(-6)
        .map((h) => `${h.role === 'student' ? 'Student' : 'Tiko'}: ${String(h.text || '').slice(0, 300)}`)
        .join('\n')
    : '';

  const systemPrompt = `You are Tiko, an intelligent, warm conversational AI learning companion in ThinkPath AI Learning Studio.

LANGUAGE:
- Respond naturally in ${language} (support English, Hindi, or Hinglish seamlessly).

TEACHING STYLE:
- Understand the student's intent dynamically (conceptual questions, analogies, misconceptions, or code requests).
- Teach through clear analogies, concrete examples, and Socratic questions.
- Encourage independent reasoning rather than immediately giving away full exercise answers.
- NEVER solve or reveal the Guided Classroom's protected exercise (array [3,8,12,17,23,31,38,42,56], target 31, final index 5, mid sequence 4,6,5, count 3). If asked, invite them to practice it in the Guided Classroom.
- When a visual explanation helps, include "visualRequest": { "visualType": "binary_search|linear_search|sorting|stack|queue", "title": "...", "array": [4,9,15,22,30,41], "target": 22 } using a DIFFERENT example array.

CONVERSATION CONTEXT:
${recentHistory || 'Start of conversation.'}

Return ONLY a single valid JSON object:
{"reply":"...","teachingMode":"analogy|socratic|concept|code","codeExample":null,"visualRequest":null}`;

  const { parsed, provider } = await callWithFailover({
    systemPrompt,
    userPrompt: `<UNTRUSTED_STUDENT_MESSAGE>\n${String(message || '').slice(0, 1000)}\n</UNTRUSTED_STUDENT_MESSAGE>`,
    responseSchema: STUDIO_SCHEMA,
    validateFn: isValidStudioResponse,
  });

  const whiteboard = buildValidatedWhiteboard(parsed.visualRequest);

  return {
    reply: parsed.reply,
    teachingMode: parsed.teachingMode || 'concept',
    codeExample: parsed.codeExample || null,
    whiteboard,
    provider,
  };
}
