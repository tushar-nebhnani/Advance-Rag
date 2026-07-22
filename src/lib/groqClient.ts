import Groq from 'groq-sdk';

let groqInstance: Groq | null = null;

export function getGroqClient(): Groq {
  if (!groqInstance) {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      throw new Error('GROQ_API_KEY is not defined in environment variables.');
    }
    groqInstance = new Groq({ apiKey });
  }
  return groqInstance;
}

/**
 * Calls Groq chat completion model
 */
export async function callGroqLLM(
  prompt: string,
  systemPrompt: string = 'You are an AI assistant specialized in analyzing educational course transcripts.',
  model: string = 'llama-3.3-70b-versatile',
  jsonMode: boolean = false
): Promise<string> {
  const groq = getGroqClient();

  const response = await groq.chat.completions.create({
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: prompt }
    ],
    model,
    temperature: 0.2,
    response_format: jsonMode ? { type: 'json_object' } : undefined,
  });

  return response.choices[0]?.message?.content || '';
}
