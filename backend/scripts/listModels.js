require('dotenv').config();

(async () => {
  const key = process.env.AI_API_KEY || process.env.GEMINI_API_KEY;
  if (!key) return console.log('AI_API_KEY .env me nahi mila');

  const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=100', {
    headers: { 'x-goog-api-key': key },
  });
  const data = await res.json();

  if (!res.ok) return console.log('Error:', res.status, data.error?.message);

  console.log('Tumhari key par ye models chalte hain (generateContent):\n');
  (data.models || [])
    .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
    .forEach((m) => console.log(m.name.replace('models/', '')));
})();