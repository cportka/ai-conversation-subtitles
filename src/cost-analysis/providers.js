/**
 * Pricing data for STT and LLM providers as of Q2 2025.
 * All prices in USD. Latency values are approximate first-token / first-result times.
 *
 * Sources: provider pricing pages (Deepgram, AssemblyAI, OpenAI, Groq, Anthropic).
 * Re-verify before production use — rates change.
 */

/**
 * Speech-to-text providers.
 * costPerMinute: USD charged per minute of audio processed.
 * realtimeStreaming: whether the provider supports true streaming (words appear as spoken).
 * diarization: whether speaker separation is available (needed for multi-speaker sessions).
 * latencyMs: typical delay from speech to first word result.
 * notes: brief capability summary.
 */
export const STT_PROVIDERS = {
  deepgram_nova2: {
    name: 'Deepgram Nova-2',
    costPerMinute: 0.0043,
    realtimeStreaming: true,
    diarization: true,
    latencyMs: 200,
    notes: 'Best latency + accuracy combo; recommended for live subtitles',
  },
  assemblyai_realtime: {
    name: 'AssemblyAI Real-Time',
    costPerMinute: 0.0064,
    realtimeStreaming: true,
    diarization: true,
    latencyMs: 300,
    notes: 'Good accuracy; slightly higher cost and latency than Deepgram',
  },
  openai_whisper: {
    name: 'OpenAI Whisper API',
    costPerMinute: 0.006,
    realtimeStreaming: false,
    diarization: false,
    latencyMs: 3000,
    notes: 'Batch only — NOT suitable for live subtitles; no streaming or diarization',
  },
  gladia: {
    name: 'Gladia',
    costPerMinute: 0.00473,
    realtimeStreaming: true,
    diarization: true,
    latencyMs: 250,
    notes: 'Competitive real-time option; European data residency available',
  },
  speechmatics: {
    name: 'Speechmatics',
    costPerMinute: 0.0067,
    realtimeStreaming: true,
    diarization: true,
    latencyMs: 350,
    notes: 'Strong accuracy for accented speech; higher per-minute cost',
  },
};

/**
 * LLM providers.
 * inputCostPerMToken: USD per 1,000,000 input tokens.
 * outputCostPerMToken: USD per 1,000,000 output tokens.
 * firstTokenMs: typical time-to-first-token in milliseconds.
 * notes: brief summary.
 */
export const LLM_PROVIDERS = {
  groq_llama3_70b: {
    name: 'Groq Llama 3.3 70B',
    inputCostPerMToken: 0.59,
    outputCostPerMToken: 0.79,
    firstTokenMs: 100,
    notes: 'Fastest first-token latency; ideal for real-time pop-up cards',
  },
  groq_llama3_8b: {
    name: 'Groq Llama 3.1 8B',
    inputCostPerMToken: 0.05,
    outputCostPerMToken: 0.08,
    firstTokenMs: 50,
    notes: 'Cheapest option; quality trade-off for complex reasoning tasks',
  },
  openai_gpt4o_mini: {
    name: 'OpenAI GPT-4o mini',
    inputCostPerMToken: 0.15,
    outputCostPerMToken: 0.60,
    firstTokenMs: 500,
    notes: 'Good quality/cost ratio; latency may feel slow for live subtitles',
  },
  openai_gpt4o: {
    name: 'OpenAI GPT-4o',
    inputCostPerMToken: 2.50,
    outputCostPerMToken: 10.00,
    firstTokenMs: 800,
    notes: 'Highest quality but expensive and too slow for real-time use',
  },
  anthropic_haiku: {
    name: 'Anthropic Claude Haiku 3.5',
    inputCostPerMToken: 0.80,
    outputCostPerMToken: 4.00,
    firstTokenMs: 300,
    notes: 'Snappy and capable; mid-range cost',
  },
  anthropic_sonnet: {
    name: 'Anthropic Claude Sonnet 3.7',
    inputCostPerMToken: 3.00,
    outputCostPerMToken: 15.00,
    firstTokenMs: 600,
    notes: 'High quality reasoning; too expensive for high-volume trigger use',
  },
};

/**
 * Infrastructure / hosting options.
 * monthlyBaseUSD: fixed monthly cost at rest (server on, no traffic).
 * scalingModel: how costs grow with more users.
 * managedService: whether ops/scaling is handled by the provider.
 * notes: summary of trade-offs.
 */
export const INFRA_OPTIONS = {
  render_starter: {
    name: 'Render (Starter)',
    monthlyBaseUSD: 7,
    scalingModel: 'vertical — upgrade plan for more capacity',
    managedService: true,
    notes: 'Zero-ops; good for prototypes; limited WebSocket concurrency on starter plan',
  },
  fly_io: {
    name: 'Fly.io',
    monthlyBaseUSD: 5,
    scalingModel: 'horizontal — auto-scales worker machines',
    managedService: true,
    notes: 'Excellent WebSocket support; per-machine billing; low latency with edge regions',
  },
  hetzner_vps: {
    name: 'Hetzner VPS (CX21)',
    monthlyBaseUSD: 4.5,
    scalingModel: 'manual — provision more VMs as needed',
    managedService: false,
    notes: 'Cheapest cloud option; EU-based; self-managed; great for cost-sensitive solo devs',
  },
  home_server: {
    name: 'Home / Bare Metal',
    monthlyBaseUSD: 30,
    scalingModel: 'fixed — limited by hardware ceiling',
    managedService: false,
    notes: 'Electricity ~$30/mo for dedicated machine; zero variable cost; reliability risk',
  },
};
