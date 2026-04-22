import { STT_PROVIDERS, LLM_PROVIDERS, INFRA_OPTIONS } from './providers.js';

/**
 * Assumptions for a typical SubtitleLive session.
 * These drive all cost estimates — change them to model different usage patterns.
 */
export const SESSION_DEFAULTS = {
  durationMinutes: 60,         // one hour per session
  wordsPerMinute: 150,         // combined both speakers
  tokensPerWord: 1.33,         // English average
  llmTriggersPerSession: 20,   // conservative classifier fires ~20× per hour
  llmContextTokens: 800,       // last 6 turns sent as prompt context per trigger
  llmOutputTokens: 50,         // ~30-word response per trigger
};

/**
 * Calculate the STT cost for a single session.
 * @param {string} providerId - Key from STT_PROVIDERS.
 * @param {object} [sessionParams] - Override SESSION_DEFAULTS fields.
 * @returns {{ provider: string, costUSD: number, realtimeStreaming: boolean, diarization: boolean, latencyMs: number }}
 */
export function sttCostPerSession(providerId, sessionParams = {}) {
  const provider = STT_PROVIDERS[providerId];
  if (!provider) throw new Error(`Unknown STT provider: ${providerId}`);
  const { durationMinutes } = { ...SESSION_DEFAULTS, ...sessionParams };
  return {
    provider: provider.name,
    costUSD: provider.costPerMinute * durationMinutes,
    realtimeStreaming: provider.realtimeStreaming,
    diarization: provider.diarization,
    latencyMs: provider.latencyMs,
  };
}

/**
 * Calculate the LLM cost for a single session.
 * @param {string} providerId - Key from LLM_PROVIDERS.
 * @param {object} [sessionParams] - Override SESSION_DEFAULTS fields.
 * @returns {{ provider: string, costUSD: number, firstTokenMs: number }}
 */
export function llmCostPerSession(providerId, sessionParams = {}) {
  const provider = LLM_PROVIDERS[providerId];
  if (!provider) throw new Error(`Unknown LLM provider: ${providerId}`);
  const { llmTriggersPerSession, llmContextTokens, llmOutputTokens } = {
    ...SESSION_DEFAULTS,
    ...sessionParams,
  };
  const inputTokens = llmTriggersPerSession * llmContextTokens;
  const outputTokens = llmTriggersPerSession * llmOutputTokens;
  const costUSD =
    (inputTokens / 1_000_000) * provider.inputCostPerMToken +
    (outputTokens / 1_000_000) * provider.outputCostPerMToken;
  return {
    provider: provider.name,
    costUSD,
    inputTokens,
    outputTokens,
    firstTokenMs: provider.firstTokenMs,
  };
}

/**
 * Total API cost (STT + LLM) for one session.
 * @param {string} sttProviderId
 * @param {string} llmProviderId
 * @param {object} [sessionParams]
 * @returns {{ stt: object, llm: object, totalCostUSD: number }}
 */
export function totalSessionCost(sttProviderId, llmProviderId, sessionParams = {}) {
  const stt = sttCostPerSession(sttProviderId, sessionParams);
  const llm = llmCostPerSession(llmProviderId, sessionParams);
  return {
    stt,
    llm,
    totalCostUSD: stt.costUSD + llm.costUSD,
  };
}

/**
 * Daily cost breakdown for a given usage tier.
 * @param {string} sttProviderId
 * @param {string} llmProviderId
 * @param {number} sessionsPerDay
 * @param {string} infraOptionId - Key from INFRA_OPTIONS.
 * @param {object} [sessionParams]
 * @returns {{ sessionsPerDay, dailyApiCostUSD, monthlyApiCostUSD, monthlyInfraCostUSD, monthlyTotalUSD, costPerSession }}
 */
export function dailyCostEstimate(
  sttProviderId,
  llmProviderId,
  sessionsPerDay,
  infraOptionId,
  sessionParams = {}
) {
  const session = totalSessionCost(sttProviderId, llmProviderId, sessionParams);
  const infra = INFRA_OPTIONS[infraOptionId];
  if (!infra) throw new Error(`Unknown infra option: ${infraOptionId}`);

  const dailyApiCostUSD = session.totalCostUSD * sessionsPerDay;
  const monthlyApiCostUSD = dailyApiCostUSD * 30;
  const monthlyTotalUSD = monthlyApiCostUSD + infra.monthlyBaseUSD;

  return {
    sessionsPerDay,
    costPerSessionUSD: session.totalCostUSD,
    dailyApiCostUSD,
    monthlyApiCostUSD,
    monthlyInfraCostUSD: infra.monthlyBaseUSD,
    monthlyTotalUSD,
    infraName: infra.name,
    sttName: session.stt.provider,
    llmName: session.llm.provider,
  };
}

/**
 * Compare all viable STT+LLM combinations for a given usage tier.
 * Filters out STT providers that don't support real-time streaming.
 * Returns results sorted by monthly total cost ascending.
 *
 * @param {number} sessionsPerDay
 * @param {string} infraOptionId
 * @param {object} [sessionParams]
 * @returns {Array<object>}
 */
export function compareProviderCombinations(sessionsPerDay, infraOptionId, sessionParams = {}) {
  const results = [];
  for (const sttId of Object.keys(STT_PROVIDERS)) {
    if (!STT_PROVIDERS[sttId].realtimeStreaming) continue; // skip batch-only providers
    for (const llmId of Object.keys(LLM_PROVIDERS)) {
      results.push(dailyCostEstimate(sttId, llmId, sessionsPerDay, infraOptionId, sessionParams));
    }
  }
  return results.sort((a, b) => a.monthlyTotalUSD - b.monthlyTotalUSD);
}

/**
 * Multi-tier summary: computes monthly totals across preset daily session volumes.
 * Useful for understanding how costs scale with growth.
 *
 * @param {string} sttProviderId
 * @param {string} llmProviderId
 * @param {string} infraOptionId
 * @param {object} [sessionParams]
 * @returns {Array<{ tier: string, sessionsPerDay: number, monthlyTotalUSD: number }>}
 */
export function tierSummary(sttProviderId, llmProviderId, infraOptionId, sessionParams = {}) {
  const tiers = [
    { tier: 'hobby', sessionsPerDay: 10 },
    { tier: 'small', sessionsPerDay: 100 },
    { tier: 'medium', sessionsPerDay: 500 },
    { tier: 'large', sessionsPerDay: 1000 },
  ];
  return tiers.map(({ tier, sessionsPerDay }) => {
    const estimate = dailyCostEstimate(
      sttProviderId,
      llmProviderId,
      sessionsPerDay,
      infraOptionId,
      sessionParams
    );
    return {
      tier,
      sessionsPerDay,
      monthlyTotalUSD: estimate.monthlyTotalUSD,
      costPerSessionUSD: estimate.costPerSessionUSD,
    };
  });
}
