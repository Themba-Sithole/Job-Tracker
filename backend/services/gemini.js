const axios = require('axios');

const MODEL = 'gemini-2.5-flash';

const extractJobFromImage = async (base64, mimeType) => {
  if (!process.env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY not configured');

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${process.env.GEMINI_API_KEY}`;

  const prompt = `This image is a screenshot of a job listing. Extract the job details and return ONLY valid JSON with keys:
company, role, location, salary, deadline (ISO date or empty string), techStack (comma-separated), description (brief summary).`;

  const { data } = await axios.post(url, {
    contents: [{
      parts: [
        { text: prompt },
        { inline_data: { mime_type: mimeType, data: base64 } },
      ],
    }],
    generationConfig: { temperature: 0.1, maxOutputTokens: 1024 },
  });

  const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('Failed to parse screenshot extraction');
  return JSON.parse(match[0]);
};

module.exports = { extractJobFromImage };
