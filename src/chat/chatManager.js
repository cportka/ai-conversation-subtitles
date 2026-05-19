import OpenAI from 'openai';
import { config } from '../../config/config.js';

let client = null;

function getClient() {
  if (!client) {
    client = new OpenAI({ apiKey: config.openai.apiKey });
  }
  return client;
}

// Exported so tests can inject a different client without env vars.
export function setClient(c) {
  client = c;
}

const conversationHistory = [];

export async function getChatGPTResponse(userMessage) {
  conversationHistory.push({ role: 'user', content: userMessage });

  // Keep context window bounded
  const recent = conversationHistory.slice(-config.openai.maxContextTurns * 2);

  const completion = await getClient().chat.completions.create({
    model: config.openai.model,
    messages: recent,
    temperature: config.openai.temperature,
  });

  const aiMessage = completion.choices[0].message.content;
  conversationHistory.push({ role: 'assistant', content: aiMessage });

  return aiMessage;
}

export function clearHistory() {
  conversationHistory.length = 0;
}
