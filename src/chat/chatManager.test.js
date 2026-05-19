import { jest } from '@jest/globals';
import { getChatGPTResponse, clearHistory, setClient } from './chatManager.js';

function makeMockClient(responseText) {
  return {
    chat: {
      completions: {
        create: jest.fn().mockResolvedValue({
          choices: [{ message: { content: responseText } }],
        }),
      },
    },
  };
}

describe('getChatGPTResponse', () => {
  beforeEach(() => {
    clearHistory();
  });

  it('returns the AI message from the completion', async () => {
    const mock = makeMockClient('Hello back!');
    setClient(mock);

    const result = await getChatGPTResponse('Hello');
    expect(result).toBe('Hello back!');
  });

  it('passes the user message in the request', async () => {
    const mock = makeMockClient('Sure thing.');
    setClient(mock);

    await getChatGPTResponse('Can you help?');
    const { messages } = mock.chat.completions.create.mock.calls[0][0];
    expect(messages.at(-1)).toEqual({ role: 'user', content: 'Can you help?' });
  });

  it('accumulates conversation history across calls', async () => {
    const mock = makeMockClient('Response');
    setClient(mock);

    await getChatGPTResponse('First message');
    await getChatGPTResponse('Second message');

    const { messages } = mock.chat.completions.create.mock.calls[1][0];
    // After first call: history = [user1, asst1]. Second call appends user2 before sending.
    // So second request gets [user1, asst1, user2] = 3 messages.
    expect(messages).toHaveLength(3);
    expect(messages[0]).toEqual({ role: 'user', content: 'First message' });
    expect(messages[2]).toEqual({ role: 'user', content: 'Second message' });
  });

  it('clearHistory resets conversation for subsequent calls', async () => {
    const mock = makeMockClient('Fresh start');
    setClient(mock);

    await getChatGPTResponse('Old message');
    clearHistory();
    await getChatGPTResponse('New message');

    const { messages } = mock.chat.completions.create.mock.calls[1][0];
    expect(messages).toHaveLength(1);
    expect(messages[0]).toEqual({ role: 'user', content: 'New message' });
  });

  it('propagates errors from the client', async () => {
    const mock = {
      chat: {
        completions: {
          create: jest.fn().mockRejectedValue(new Error('API unavailable')),
        },
      },
    };
    setClient(mock);

    await expect(getChatGPTResponse('Hello')).rejects.toThrow('API unavailable');
  });
});
