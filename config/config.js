export const config = {
  openai: {
    apiKey: process.env.OPENAI_API_KEY ?? '',
    model: process.env.OPENAI_MODEL ?? 'gpt-4o-mini',
    maxContextTurns: 20,
    temperature: 0.7,
  },
  transcription: {
    intervalMs: 5000,
  },
};
