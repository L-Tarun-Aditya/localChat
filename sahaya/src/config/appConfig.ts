// appConfig.ts — Central configuration for all tunable thresholds.
// Nothing here should be a secret.
// Nothing here should require a native build to change.
// Changing values here is a JS-layer change, deliverable via EAS Update.

export const appConfig = {
  // ---------------------------------------------------------------------------
  // Context management
  // ---------------------------------------------------------------------------
  context: {
    /**
     * Context window capacity in tokens.
     * For Gemma 3 270M loaded with n_ctx=4096 in llama.rn.
     * This is the application-level threshold — NOT the model's maximum.
     * The application reserves headroom for:
     *   - system prompt (~200 tokens)
     *   - retrieved memory context (~300 tokens)
     *   - current user message (~100 tokens)
     *   - generated response (~512 tokens)
     * So the usable conversation history budget is ~4096 - 1112 ≈ 2984 tokens.
     * We set maxTokenCapacity to the full n_ctx so context tracking is accurate,
     * and compressionThresholdFraction determines when to surface the compression action.
     */
    maxTokenCapacity: 4096,

    /**
     * Compression is surfaced to the user when token usage exceeds this fraction.
     * 0.70 leaves headroom for system prompt + memories + response within 4096.
     */
    compressionThresholdFraction: 0.70,

    /**
     * Character-to-token approximation when the runtime doesn't expose exact counts.
     * Gemma 3 uses a SentencePiece tokenizer; ~3.5–4 chars/token for English,
     * slightly different for Kannada. 4 is a safe conservative estimate.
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

    /** Maximum number of candidate memories returned to the inference
     *  provider per request. Keeps the context compact. */
    maxRetrievedMemories: 8,

    /** Maximum character length of the compact memory context block
     *  injected into the system prompt. */
    maxMemoryContextChars: 1200,
  },

  // ---------------------------------------------------------------------------
  // Model download / management
  // ---------------------------------------------------------------------------
  model: {
    /** Minimum free storage bytes required before starting a download.
     *  This is a safety margin on top of the model's own requiredStorage. */
    minimumStorageSafetyMarginBytes: 500 * 1024 * 1024, // 500 MB

    /** Maximum number of download retry attempts before surfacing an error. */
    maxDownloadRetries: 3,

    /** Delay in milliseconds between retry attempts. */
    downloadRetryDelayMs: 2000,
  },

  // ---------------------------------------------------------------------------
  // Online fallback
  // ---------------------------------------------------------------------------
  online: {
    /** Request timeout in milliseconds for the online provider. */
    requestTimeoutMs: 30_000,

    /** The Sarvam V1 model identifier. Do not change to V2 without a full
     *  review — V2 is beta as of this implementation. */
    sarvamModel: 'sarvam-105b',

    /** The Sarvam V1 endpoint path. The base URL comes from the server proxy,
     *  never from the client bundle. */
    sarvamEndpointPath: '/v1/chat/completions',
  },

  // ---------------------------------------------------------------------------
  // Storage paths
  // ---------------------------------------------------------------------------
  storage: {
    /** SQLite database filename for conversations and memories. */
    databaseName: 'sahaya.db',

    /** Subdirectory within the app's document directory where model files live. */
    modelDirectory: 'models',

    /** Subdirectory for in-progress downloads (cleaned up after install). */
    downloadTempDirectory: 'downloads_temp',
  },

  // ---------------------------------------------------------------------------
  // UI
  // ---------------------------------------------------------------------------
  ui: {
    /** Show the in-chat model picker for side-by-side local model experiments. */
    chatModelSelectorEnabled: true,
    /** Debounce delay in ms for the context compression check after each message. */
    compressionCheckDebounceMs: 300,

    /** Maximum characters shown in a conversation list item preview. */
    conversationPreviewChars: 80,
  },
} as const;

export type AppConfig = typeof appConfig;
