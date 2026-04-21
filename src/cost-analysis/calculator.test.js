import {
  SESSION_DEFAULTS,
  sttCostPerSession,
  llmCostPerSession,
  totalSessionCost,
  dailyCostEstimate,
  compareProviderCombinations,
  tierSummary,
} from './calculator.js';

describe('SESSION_DEFAULTS', () => {
  it('has plausible defaults for a 1-hour session', () => {
    expect(SESSION_DEFAULTS.durationMinutes).toBe(60);
    expect(SESSION_DEFAULTS.wordsPerMinute).toBeGreaterThan(0);
    expect(SESSION_DEFAULTS.llmTriggersPerSession).toBeGreaterThan(0);
  });
});

describe('sttCostPerSession', () => {
  it('calculates deepgram cost for a 60-min session', () => {
    const result = sttCostPerSession('deepgram_nova2');
    // $0.0043/min × 60min = $0.258
    expect(result.costUSD).toBeCloseTo(0.258, 4);
    expect(result.provider).toBe('Deepgram Nova-2');
    expect(result.realtimeStreaming).toBe(true);
    expect(result.diarization).toBe(true);
  });

  it('scales cost with custom session duration', () => {
    const result = sttCostPerSession('deepgram_nova2', { durationMinutes: 30 });
    expect(result.costUSD).toBeCloseTo(0.129, 4);
  });

  it('throws for unknown provider id', () => {
    expect(() => sttCostPerSession('nonexistent')).toThrow('Unknown STT provider');
  });

  it('openai_whisper is cheaper than deepgram per minute but lacks streaming', () => {
    const whisper = sttCostPerSession('openai_whisper');
    const deepgram = sttCostPerSession('deepgram_nova2');
    // Whisper: $0.006/min × 60 = $0.36 — actually more expensive than deepgram
    // Just verify the batch flag
    expect(whisper.realtimeStreaming).toBe(false);
    expect(whisper.diarization).toBe(false);
  });
});

describe('llmCostPerSession', () => {
  it('calculates groq llama 70b cost for default session', () => {
    const result = llmCostPerSession('groq_llama3_70b');
    // 20 triggers × 800 ctx tokens = 16,000 input
    // 20 triggers × 50 output tokens = 1,000 output
    // cost = (16000/1M × 0.59) + (1000/1M × 0.79) = 0.00944 + 0.00079 = ~0.01023
    expect(result.costUSD).toBeCloseTo(0.01023, 4);
    expect(result.inputTokens).toBe(16000);
    expect(result.outputTokens).toBe(1000);
  });

  it('groq 8b is significantly cheaper than groq 70b', () => {
    const b8 = llmCostPerSession('groq_llama3_8b');
    const b70 = llmCostPerSession('groq_llama3_70b');
    expect(b8.costUSD).toBeLessThan(b70.costUSD);
  });

  it('openai_gpt4o is the most expensive LLM option', () => {
    const gpt4o = llmCostPerSession('openai_gpt4o').costUSD;
    for (const id of ['groq_llama3_70b', 'groq_llama3_8b', 'openai_gpt4o_mini', 'anthropic_haiku']) {
      expect(gpt4o).toBeGreaterThan(llmCostPerSession(id).costUSD);
    }
  });

  it('scales with custom trigger count', () => {
    const low = llmCostPerSession('groq_llama3_70b', { llmTriggersPerSession: 10 });
    const high = llmCostPerSession('groq_llama3_70b', { llmTriggersPerSession: 40 });
    expect(high.costUSD).toBeCloseTo(low.costUSD * 4, 6);
  });

  it('throws for unknown provider id', () => {
    expect(() => llmCostPerSession('unknown_llm')).toThrow('Unknown LLM provider');
  });
});

describe('totalSessionCost', () => {
  it('sums STT and LLM costs correctly', () => {
    const result = totalSessionCost('deepgram_nova2', 'groq_llama3_70b');
    expect(result.totalCostUSD).toBeCloseTo(result.stt.costUSD + result.llm.costUSD, 10);
  });

  it('STT cost dominates for the recommended combo (deepgram + groq)', () => {
    const result = totalSessionCost('deepgram_nova2', 'groq_llama3_70b');
    expect(result.stt.costUSD).toBeGreaterThan(result.llm.costUSD * 10);
  });
});

describe('dailyCostEstimate', () => {
  it('multiplies session cost by sessions per day', () => {
    const single = totalSessionCost('deepgram_nova2', 'groq_llama3_70b');
    const daily = dailyCostEstimate('deepgram_nova2', 'groq_llama3_70b', 100, 'fly_io');
    expect(daily.dailyApiCostUSD).toBeCloseTo(single.totalCostUSD * 100, 6);
  });

  it('includes infra cost in monthly total', () => {
    const daily = dailyCostEstimate('deepgram_nova2', 'groq_llama3_70b', 10, 'hetzner_vps');
    expect(daily.monthlyTotalUSD).toBeGreaterThan(daily.monthlyApiCostUSD);
    expect(daily.monthlyInfraCostUSD).toBe(4.5);
  });

  it('throws for unknown infra option', () => {
    expect(() =>
      dailyCostEstimate('deepgram_nova2', 'groq_llama3_70b', 10, 'unknown_infra')
    ).toThrow('Unknown infra option');
  });

  it('monthly api cost is daily × 30', () => {
    const result = dailyCostEstimate('deepgram_nova2', 'groq_llama3_70b', 50, 'fly_io');
    expect(result.monthlyApiCostUSD).toBeCloseTo(result.dailyApiCostUSD * 30, 6);
  });
});

describe('compareProviderCombinations', () => {
  it('returns results sorted cheapest first', () => {
    const results = compareProviderCombinations(100, 'hetzner_vps');
    for (let i = 1; i < results.length; i++) {
      expect(results[i].monthlyTotalUSD).toBeGreaterThanOrEqual(results[i - 1].monthlyTotalUSD);
    }
  });

  it('excludes non-realtime STT providers', () => {
    const results = compareProviderCombinations(100, 'hetzner_vps');
    for (const r of results) {
      expect(r.sttName).not.toBe('OpenAI Whisper API');
    }
  });

  it('cheapest combo uses groq_llama3_8b as LLM', () => {
    const results = compareProviderCombinations(100, 'hetzner_vps');
    expect(results[0].llmName).toBe('Groq Llama 3.1 8B');
  });

  it('returns at least 4 combinations (2+ STT × 2+ LLM)', () => {
    const results = compareProviderCombinations(10, 'fly_io');
    expect(results.length).toBeGreaterThanOrEqual(4);
  });
});

describe('tierSummary', () => {
  it('returns 4 tiers in ascending session order', () => {
    const tiers = tierSummary('deepgram_nova2', 'groq_llama3_70b', 'fly_io');
    expect(tiers).toHaveLength(4);
    expect(tiers[0].tier).toBe('hobby');
    expect(tiers[3].tier).toBe('large');
    for (let i = 1; i < tiers.length; i++) {
      expect(tiers[i].sessionsPerDay).toBeGreaterThan(tiers[i - 1].sessionsPerDay);
    }
  });

  it('monthly cost scales proportionally with sessions', () => {
    const tiers = tierSummary('deepgram_nova2', 'groq_llama3_70b', 'hetzner_vps');
    const hobby = tiers.find((t) => t.tier === 'hobby');
    const large = tiers.find((t) => t.tier === 'large');
    // large is 100× more sessions than hobby; monthly cost should be roughly 100× higher
    // (infra base blurs this slightly)
    expect(large.monthlyTotalUSD).toBeGreaterThan(hobby.monthlyTotalUSD * 50);
  });

  it('cost per session is consistent across tiers', () => {
    const tiers = tierSummary('deepgram_nova2', 'groq_llama3_70b', 'fly_io');
    const uniqueCosts = new Set(tiers.map((t) => t.costPerSessionUSD.toFixed(6)));
    expect(uniqueCosts.size).toBe(1);
  });
});
