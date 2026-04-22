// import mic from 'mic';
// import { transcribeAudio } from './whisperApi'; // or local whisper runner

export function startTranscription(callback) {
  // Mock implementation: cycles through sample utterances every 5 seconds.
  const texts = ['hello?', 'how are you?', 'I am fine.', 'what about you?', 'goodbye!'];
  let index = 0;

  const intervalId = setInterval(() => {
    if (index >= texts.length) index = 0;
    callback(texts[index]);
    index++;
  }, 5000);

  // Return a stop function so callers can clean up.
  return () => clearInterval(intervalId);

  /*
  const microphone = mic({
    rate: '16000',
    channels: '1',
    debug: false
  });

  const micInputStream = microphone.getAudioStream();
  micInputStream.on('data', async (data) => {
    const text = await transcribeAudio(data);
    if (text) callback(text);
  });
  microphone.start();
  */
}
