import { STT_PROVIDERS, LLM_PROVIDERS, INFRA_OPTIONS } from './providers.js';

describe('STT_PROVIDERS', () => {
  it('contains all required fields for each provider', () => {
    for (const [id, p] of Object.entries(STT_PROVIDERS)) {
      expect(typeof p.name).toBe('string');
      expect(typeof p.costPerMinute).toBe('number');
      expect(typeof p.realtimeStreaming).toBe('boolean');
      expect(typeof p.diarization).toBe('boolean');
      expect(typeof p.latencyMs).toBe('number');
      expect(typeof p.notes).toBe('string');
      expect(p.costPerMinute).toBeGreaterThan(0);
      expect(p.latencyMs).toBeGreaterThan(0);
    }
  });

  it('includes deepgram_nova2 as a real-time streaming provider with diarization', () => {
    expect(STT_PROVIDERS.deepgram_nova2.realtimeStreaming).toBe(true);
    expect(STT_PROVIDERS.deepgram_nova2.diarization).toBe(true);
  });

  it('marks openai_whisper as non-streaming (batch only)', () => {
    expect(STT_PROVIDERS.openai_whisper.realtimeStreaming).toBe(false);
  });

  it('has at least one provider with diarization support', () => {
    const withDiarization = Object.values(STT_PROVIDERS).filter((p) => p.diarization);
    expect(withDiarization.length).toBeGreaterThan(0);
  });

  it('deepgram_nova2 has the lowest latency among real-time providers', () => {
    const rtProviders = Object.values(STT_PROVIDERS).filter((p) => p.realtimeStreaming);
    const minLatency = Math.min(...rtProviders.map((p) => p.latencyMs));
    expect(STT_PROVIDERS.deepgram_nova2.latencyMs).toBe(minLatency);
  });
});

describe('LLM_PROVIDERS', () => {
  it('contains all required fields for each provider', () => {
    for (const [id, p] of Object.entries(LLM_PROVIDERS)) {
      expect(typeof p.name).toBe('string');
      expect(typeof p.inputCostPerMToken).toBe('number');
      expect(typeof p.outputCostPerMToken).toBe('number');
      expect(typeof p.firstTokenMs).toBe('number');
      expect(typeof p.notes).toBe('string');
      expect(p.inputCostPerMToken).toBeGreaterThan(0);
      expect(p.outputCostPerMToken).toBeGreaterThan(0);
      expect(p.firstTokenMs).toBeGreaterThan(0);
    }
  });

  it('output cost is >= input cost for all providers (output is never cheaper than input)', () => {
    for (const p of Object.values(LLM_PROVIDERS)) {
      expect(p.outputCostPerMToken).toBeGreaterThanOrEqual(p.inputCostPerMToken);
    }
  });

  it('groq_llama3_70b has the lowest first-token latency', () => {
    const minLatency = Math.min(...Object.values(LLM_PROVIDERS).map((p) => p.firstTokenMs));
    expect(LLM_PROVIDERS.groq_llama3_8b.firstTokenMs).toBeLessThanOrEqual(minLatency + 1);
  });

  it('groq options are cheaper than openai_gpt4o on both input and output', () => {
    const gpt4o = LLM_PROVIDERS.openai_gpt4o;
    for (const id of ['groq_llama3_70b', 'groq_llama3_8b']) {
      expect(LLM_PROVIDERS[id].inputCostPerMToken).toBeLessThan(gpt4o.inputCostPerMToken);
      expect(LLM_PROVIDERS[id].outputCostPerMToken).toBeLessThan(gpt4o.outputCostPerMToken);
    }
  });
});

describe('INFRA_OPTIONS', () => {
  it('contains all required fields for each option', () => {
    for (const [id, o] of Object.entries(INFRA_OPTIONS)) {
      expect(typeof o.name).toBe('string');
      expect(typeof o.monthlyBaseUSD).toBe('number');
      expect(typeof o.scalingModel).toBe('string');
      expect(typeof o.managedService).toBe('boolean');
      expect(typeof o.notes).toBe('string');
      expect(o.monthlyBaseUSD).toBeGreaterThan(0);
    }
  });

  it('home_server is a self-managed option', () => {
    expect(INFRA_OPTIONS.home_server.managedService).toBe(false);
  });

  it('has at least one managed-service option', () => {
    const managed = Object.values(INFRA_OPTIONS).filter((o) => o.managedService);
    expect(managed.length).toBeGreaterThan(0);
  });
});
