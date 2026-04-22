import { jest } from '@jest/globals';
import { startTranscription } from './transcriber.js';

jest.useFakeTimers();

describe('startTranscription', () => {
  afterEach(() => {
    jest.clearAllTimers();
  });

  it('calls the callback with a string after 5 seconds', () => {
    const mockCallback = jest.fn();
    const stop = startTranscription(mockCallback);

    jest.advanceTimersByTime(5000);
    expect(mockCallback).toHaveBeenCalledTimes(1);
    expect(mockCallback).toHaveBeenCalledWith(expect.any(String));

    stop();
  });

  it('calls the callback multiple times as time advances', () => {
    const mockCallback = jest.fn();
    const stop = startTranscription(mockCallback);

    jest.advanceTimersByTime(15000); // 3 intervals
    expect(mockCallback).toHaveBeenCalledTimes(3);

    stop();
  });

  it('cycles back to the first text after exhausting the list', () => {
    const mockCallback = jest.fn();
    const stop = startTranscription(mockCallback);

    jest.advanceTimersByTime(5000 * 6); // 6 intervals — list has 5 items, so wraps once
    expect(mockCallback).toHaveBeenCalledTimes(6);
    // First and sixth calls should both be 'hello?'
    expect(mockCallback.mock.calls[0][0]).toBe('hello?');
    expect(mockCallback.mock.calls[5][0]).toBe('hello?');

    stop();
  });

  it('returns a stop function that halts callbacks', () => {
    const mockCallback = jest.fn();
    const stop = startTranscription(mockCallback);

    jest.advanceTimersByTime(5000);
    expect(mockCallback).toHaveBeenCalledTimes(1);

    stop();
    jest.advanceTimersByTime(10000);
    expect(mockCallback).toHaveBeenCalledTimes(1); // no new calls after stop
  });
});
