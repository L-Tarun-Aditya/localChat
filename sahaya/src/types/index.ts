// Core domain types for [ai]sahaya
// All domain logic references these types. Never scatter ad-hoc type definitions
// throughout the codebase — add them here and export.

// ---------------------------------------------------------------------------
// Message & Conversation
// ---------------------------------------------------------------------------

export type MessageRole = 'system' | 'user' | 'assistant';

export type GeminiTransport = 'usb-proxy' | 'direct';

export type GeminiConnectionMode = 'auto' | 'usb-proxy' | 'direct';

export interface Message {
  id: string;
  conversationId: string;
  role: MessageRole;
  content: string;
  createdAt: number; // Unix ms
  metadata?: MessageMetadata;
}

export interface MessageMetadata {
  /** Provider that generated the response */
  provider?: 'gemini' | 'unknown';
  /** Whether the request traveled via USB laptop proxy or direct phone internet */
  transport?: GeminiTransport;
  /** Gemini model name used for this response */
  model?: string;
  /** Approximate token count if available */
  tokenCount?: number;
  /** Whether the message was streamed */
  streamed?: boolean;
}

export type CompressionStatus = 'none' | 'compressed' | 'partial';

export interface Conversation {
  id: string;
  title: string;
  createdAt: number; // Unix ms
  updatedAt: number; // Unix ms
  compressionStatus: CompressionStatus;
  /** Approximate total token usage for context management */
  approximateTokenCount: number;
}

export interface ConversationWithMessages extends Conversation {
  messages: Message[];
}

// ---------------------------------------------------------------------------
// Memory
// ---------------------------------------------------------------------------

export type MemoryType =
  | 'preference'
  | 'fact'
  | 'goal'
  | 'relationship'
  | 'event'
  | 'skill'
  | 'other';

export type MemoryStatus = 'active' | 'stale' | 'archived';

export interface MemoryEntity {
  name: string;
  type: string;
}

export interface MemoryRelationship {
  subject: string;
  predicate: string;
  object: string;
}

export interface Memory {
  id: string;
  content: string;
  type: MemoryType;
  entities: MemoryEntity[];
  relationships: MemoryRelationship[];
  /** Classifier confidence 0.0–1.0 */
  confidence: number;
  sourceConversationId: string | null;
  createdAt: number; // Unix ms
  updatedAt: number; // Unix ms
  lastUsedAt: number; // Unix ms
  status: MemoryStatus;
}

// ---------------------------------------------------------------------------
// Gemini / Generation
// ---------------------------------------------------------------------------

export interface GenerationChunk {
  delta: string;
  done: boolean;
  transport?: GeminiTransport;
}

export interface GeminiMessage {
  role: MessageRole;
  content: string;
}

export interface GeminiOptions {
  signal?: AbortSignal;
  model?: string;
  temperature?: number;
  maxOutputTokens?: number;
}

export interface GeminiSettingsConfig {
  apiKey: string;
  model: string;
  proxyUrl: string;
  mode: GeminiConnectionMode;
}

// ---------------------------------------------------------------------------
// Memory Classifier
// ---------------------------------------------------------------------------

export type MemoryClassifierAction = 'create' | 'update' | 'ignore';

export interface MemoryClassifierResult {
  action: MemoryClassifierAction;
  topic: string;
  relatedMemoryIds: string[];
  confidence: number;
  retention: boolean;
  suggestedContent?: string;
  entities?: MemoryEntity[];
  relationships?: MemoryRelationship[];
}

// ---------------------------------------------------------------------------
// Context Manager
// ---------------------------------------------------------------------------

export interface ContextState {
  approximateTokenCount: number;
  configuredCapacity: number;
  compressionThreshold: number;
  compressionRecommended: boolean;
}

// ---------------------------------------------------------------------------
// App Error (structured — see errors.ts for full codes)
// ---------------------------------------------------------------------------

export type AppErrorCode =
  | 'GENERATION_FAILED'
  | 'GENERATION_CANCELLED'
  | 'MEMORY_OPERATION_FAILED'
  | 'GEMINI_API_KEY_MISSING'
  | 'GEMINI_REQUEST_FAILED'
  | 'USB_PROXY_UNREACHABLE'
  | 'NETWORK_UNAVAILABLE'
  | 'CONVERSATION_NOT_FOUND'
  | 'MEMORY_NOT_FOUND'
  | 'DATABASE_ERROR'
  | 'UNKNOWN';

export interface AppError {
  code: AppErrorCode;
  message: string;
  /** Original underlying error, if any */
  cause?: unknown;
  /** Whether a retry might succeed */
  retryable: boolean;
}
