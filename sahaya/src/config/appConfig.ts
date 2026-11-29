// appConfig.ts — Central configuration for all tunable thresholds.
// Secret API keys should live in `.env` (never hardcode keys here).

export const appConfig = {
  // ---------------------------------------------------------------------------
  // Context management
  // ---------------------------------------------------------------------------
  context: {
    /**
     * Application-level conversation context budget in tokens before offering
     * optional history compression in the chat UI.
     */
    maxTokenCapacity: 16384,

    /**
     * Compression is surfaced to the user when token usage exceeds this fraction.
     */
    compressionThresholdFraction: 0.70,

    /**
     * Character-to-token approximation for English and Kannada text.
     */
    charsPerTokenApproximation: 4,
  },

  // ---------------------------------------------------------------------------
  // Memory classifier
  // ---------------------------------------------------------------------------
  memory: {
    /** Minimum classifier confidence to accept a 'create' action. */
    createConfidenceThreshold: 0.65,

    /** Minimum classifier confidence to accept an 'update' action. */
    updateConfidenceThreshold: 0.55,

    /** Days of inactivity after which a memory is considered stale
     *  and surfaced to the user for review. */
    staleDaysThreshold: 60,

    /** Maximum number of candidate memories returned per request. */
    maxRetrievedMemories: 8,

    /** Maximum character length of the compact memory context block
     *  injected into the system prompt. */
    maxMemoryContextChars: 1200,
  },

  // ---------------------------------------------------------------------------
  // Gemini API & USB laptop proxy
  // ---------------------------------------------------------------------------
  gemini: {
    /** Default Gemini model when none is configured in .env or Settings. */
    defaultModel: 'gemini-2.5-flash',

    /** Available models for quick switching in Settings. */
    availableModels: [
      'gemini-2.5-flash',
      'gemini-2.5-pro',
      'gemini-2.0-flash',
    ] as const,

    /** Default laptop USB proxy URL reached via `adb reverse tcp:8787 tcp:8787`. */
    defaultProxyUrl: 'http://127.0.0.1:8787',

    /** Official Google Gemini REST API base URL for direct internet mode. */
    apiBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',

    /** Health check timeout when probing the USB laptop proxy in auto mode. */
    proxyProbeTimeoutMs: 800,

    /** Request timeout in milliseconds for Gemini requests. */
    requestTimeoutMs: 60_000,

    /** Bilingual system instruction sent to Gemini. */
    systemInstruction:
      'You are [ai]sahaya, a warm, concise, and helpful assistant fluent in English and Kannada. ' +
      'Respond naturally in the language the user uses (Kannada or English), and keep answers clear and practical.',
  },

  // ---------------------------------------------------------------------------
  // Storage paths
  // ---------------------------------------------------------------------------
  storage: {
    /** SQLite database filename for conversations and memories. */
    databaseName: 'sahaya.db',
  },

  // ---------------------------------------------------------------------------
  // UI
  // ---------------------------------------------------------------------------
  ui: {
    /** Debounce delay in ms for the context compression check after each message. */
    compressionCheckDebounceMs: 300,

    /** Maximum characters shown in a conversation list item preview. */
    conversationPreviewChars: 80,
  },
} as const;

export type AppConfig = typeof appConfig;
