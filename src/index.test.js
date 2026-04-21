// In Jest ESM mode (--experimental-vm-modules), jest.mock() is not auto-hoisted.
// Use jest.unstable_mockModule() with dynamic import() instead.
import { jest } from '@jest/globals';

const mockGetChatGPTResponse = jest.fn();
const mockDisplayMessage = jest.fn();
const mockStartTranscription = jest.fn();

jest.unstable_mockModule('./chat/chatManager.js', () => ({
  getChatGPTResponse: mockGetChatGPTResponse,
}));
jest.unstable_mockModule('./ui/cliDisplay.js', () => ({
  displayMessage: mockDisplayMessage,
}));
jest.unstable_mockModule('./audio-input/transcriber.js', () => ({
  startTranscription: mockStartTranscription,
}));

const { main, processTranscription, setupTranscription } = await import('./index.js');

describe('Index module', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('processTranscription', () => {
    it('gets response from chat service and displays it', async () => {
      mockGetChatGPTResponse.mockResolvedValue('mocked response');

      const result = await processTranscription('test input');

      expect(mockGetChatGPTResponse).toHaveBeenCalledWith('test input');
      expect(mockDisplayMessage).toHaveBeenCalledWith('mocked response');
      expect(result).toBe('mocked response');
    });

    it('propagates errors from the chat service', async () => {
      mockGetChatGPTResponse.mockRejectedValue(new Error('API error'));

      await expect(processTranscription('test input')).rejects.toThrow('API error');
      expect(mockDisplayMessage).not.toHaveBeenCalled();
    });
  });

  describe('setupTranscription', () => {
    it('calls startTranscription with processTranscription as the callback', () => {
      mockStartTranscription.mockReturnValue('transcription instance');

      const result = setupTranscription();

      expect(mockStartTranscription).toHaveBeenCalledTimes(1);
      expect(mockStartTranscription.mock.calls[0][0]).toBe(processTranscription);
      expect(result).toBe('transcription instance');
    });
  });

  describe('main', () => {
    it('invokes setupTranscription', () => {
      mockStartTranscription.mockReturnValue(null);
      main();
      expect(mockStartTranscription).toHaveBeenCalledTimes(1);
    });
  });
});
