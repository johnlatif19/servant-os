import { fallbackGenerate } from './fallback.js';

/**
 * Optional free AI provider (e.g., Groq free tier, Google Gemini free tier).
 * Configure via env: AI_PROVIDER_URL, AI_PROVIDER_KEY, AI_MODEL.
 * If missing → fallback.
 */
export async function generateAI({ prompt, type }) {
  const url = process.env.AI_PROVIDER_URL;
  const key = process.env.AI_PROVIDER_KEY;
  const model = process.env.AI_MODEL;

  if (!url || !key) {
    return fallbackGenerate(prompt, type);
  }

  const systemPrompt =
    'أنت مساعد لخدام في خدمة شباب الكنيسة. قدّم اقتراحات عملية ومختصرة بالعربية. ' +
    'لا تطلب أو تستخدم أي بيانات شخصية. وضّح أن الاقتراحات تحتاج مراجعة من الخادم.';

  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `${type}\n${prompt}` },
        ],
        temperature: 0.7,
        max_tokens: 800,
      }),
    });

    if (!r.ok) return fallbackGenerate(prompt, type);
    const json = await r.json();
    const content = json.choices?.[0]?.message?.content || '';
    if (!content) return fallbackGenerate(prompt, type);

    return {
      source: 'ai',
      content,
      note: 'اقتراحات مولّدة آلياً. راجعها مع الكتاب المقدس والمراجع المعتمدة.',
    };
  } catch {
    return fallbackGenerate(prompt, type);
  }
}