const Groq = require('groq-sdk');

const HEAVY_MODEL = 'llama-3.3-70b-versatile';
const LIGHT_MODEL = 'llama-3.1-8b-instant';

let client;

const getClient = () => {
  if (!client) {
    if (!process.env.GROQ_API_KEY) throw new Error('GROQ_API_KEY not configured');
    client = new Groq({ apiKey: process.env.GROQ_API_KEY });
  }
  return client;
};

const chat = async (prompt, { model = HEAVY_MODEL, maxTokens = 1500 } = {}) => {
  const groq = getClient();
  const completion = await groq.chat.completions.create({
    model,
    max_tokens: maxTokens,
    messages: [{ role: 'user', content: prompt }],
  });
  return completion.choices[0]?.message?.content?.trim() || '';
};

const extractJobFromText = async (text) => {
  const prompt = `Extract job listing details from the text below. Return ONLY valid JSON with these keys:
company, role, location, salary, deadline (ISO date or empty string), techStack (comma-separated), description (brief summary).

Text:
${text.slice(0, 12000)}`;

  const raw = await chat(prompt, { model: LIGHT_MODEL, maxTokens: 800 });
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('Failed to parse job extraction');
  return JSON.parse(match[0]);
};

const generateCoverLetter = (jobTitle, description, profile) =>
  chat(`Write a concise professional cover letter (3 short paragraphs) for a ${jobTitle} role.
Job description: ${description}
Candidate profile: ${JSON.stringify(profile)}
Be direct and impactful. No placeholders.`);

const generateInterviewQuestions = (role, company) =>
  chat(`List 6 likely interview questions for a ${role} role at ${company || 'a tech company'}.
Include 2 technical, 2 behavioural, and 2 role-specific questions.
Format as a numbered list with a one-line tip for each.`);

const estimateSalary = (role, location) =>
  chat(`Give a concise salary estimate for a ${role} in ${location}.
Include: junior range, mid range, senior range, and 2 factors that affect pay. Keep it under 120 words.`);

const generateCV = (template, job, profile, summaryOverride) =>
  chat(`Generate a professional CV for template style "${template}" tailored to ${job.company} — ${job.role}.
Candidate profile: ${JSON.stringify(profile)}
${summaryOverride ? `Summary override: ${summaryOverride}` : ''}
Include: profile summary (3 sentences), key skills (6 items), experience highlights, education.
Format as clean readable text with section headers.`);

module.exports = {
  chat,
  extractJobFromText,
  generateCoverLetter,
  generateInterviewQuestions,
  estimateSalary,
  generateCV,
};
