// ConversationRepository — persistent conversation and message storage via SQLite.
// UI components never touch the database directly; they call this repository.

import * as SQLite from 'expo-sqlite';
import * as Crypto from 'expo-crypto';
import type { Conversation, ConversationWithMessages, Message, CompressionStatus } from '../types';
import { appConfig } from '../config/appConfig';
import { createAppError } from '../utils/errors';

export interface IConversationRepository {
  initialize(): Promise<void>;
  createConversation(title: string): Promise<Conversation>;
  getConversation(id: string): Promise<ConversationWithMessages | null>;
  getAllConversations(): Promise<Conversation[]>;
  addMessage(message: Omit<Message, 'id'>): Promise<Message>;
  updateConversationTitle(id: string, title: string): Promise<void>;
  updateCompressionStatus(id: string, status: CompressionStatus): Promise<void>;
  updateTokenCount(id: string, count: number): Promise<void>;
  deleteConversation(id: string): Promise<void>;
  getMessages(conversationId: string): Promise<Message[]>;
}

export class ConversationRepository implements IConversationRepository {
  private db: SQLite.SQLiteDatabase | null = null;

  async initialize(): Promise<void> {
    try {
      this.db = await SQLite.openDatabaseAsync(appConfig.storage.databaseName);
      await this.createSchema();
    } catch (err) {
      throw createAppError('DATABASE_ERROR', 'Failed to initialize conversation database.', false, err);
    }
  }

  private getDb(): SQLite.SQLiteDatabase {
    if (!this.db) throw createAppError('DATABASE_ERROR', 'Database not initialized.', false);
    return this.db;
  }

  private async createSchema(): Promise<void> {
    const db = this.getDb();
    await db.execAsync(`
      PRAGMA journal_mode = WAL;

      CREATE TABLE IF NOT EXISTS conversations (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        compression_status TEXT NOT NULL DEFAULT 'none',
        approximate_token_count INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS messages (
        id TEXT PRIMARY KEY NOT NULL,
        conversation_id TEXT NOT NULL,
        role TEXT NOT NULL,
        content TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        metadata TEXT,
        FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_messages_conversation_id
        ON messages(conversation_id);
      CREATE INDEX IF NOT EXISTS idx_conversations_updated_at
        ON conversations(updated_at DESC);
    `);
  }

  async createConversation(title: string): Promise<Conversation> {
    const db = this.getDb();
    const id = await this.generateId();
    const now = Date.now();
    const conversation: Conversation = {
      id,
      title,
      createdAt: now,
      updatedAt: now,
      compressionStatus: 'none',
      approximateTokenCount: 0,
    };

    await db.runAsync(
      `INSERT INTO conversations (id, title, created_at, updated_at, compression_status, approximate_token_count)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, title, now, now, 'none', 0],
    );

    return conversation;
  }

  async getConversation(id: string): Promise<ConversationWithMessages | null> {
    const db = this.getDb();
    const row = await db.getFirstAsync<ConversationRow>(
      'SELECT * FROM conversations WHERE id = ?',
      [id],
    );
    if (!row) return null;

    const messages = await this.getMessages(id);
    return { ...this.rowToConversation(row), messages };
  }

  async getAllConversations(): Promise<Conversation[]> {
    const db = this.getDb();
    const rows = await db.getAllAsync<ConversationRow>(
      'SELECT * FROM conversations ORDER BY updated_at DESC',
    );
    return rows.map(this.rowToConversation);
  }

  async addMessage(msg: Omit<Message, 'id'>): Promise<Message> {
    const db = this.getDb();
    const id = await this.generateId();
    const message: Message = { ...msg, id };

    await db.runAsync(
      `INSERT INTO messages (id, conversation_id, role, content, created_at, metadata)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        id,
        msg.conversationId,
        msg.role,
        msg.content,
        msg.createdAt,
        msg.metadata ? JSON.stringify(msg.metadata) : null,
      ],
    );

    // Update conversation's updated_at
    await db.runAsync(
      'UPDATE conversations SET updated_at = ? WHERE id = ?',
      [Date.now(), msg.conversationId],
    );

    return message;
  }

  async updateConversationTitle(id: string, title: string): Promise<void> {
    const db = this.getDb();
    await db.runAsync(
      'UPDATE conversations SET title = ?, updated_at = ? WHERE id = ?',
      [title, Date.now(), id],
    );
  }

  async updateCompressionStatus(id: string, status: CompressionStatus): Promise<void> {
    const db = this.getDb();
    await db.runAsync(
      'UPDATE conversations SET compression_status = ?, updated_at = ? WHERE id = ?',
      [status, Date.now(), id],
    );
  }

  async updateTokenCount(id: string, count: number): Promise<void> {
    const db = this.getDb();
    await db.runAsync(
      'UPDATE conversations SET approximate_token_count = ? WHERE id = ?',
      [count, id],
    );
  }

  async deleteConversation(id: string): Promise<void> {
    const db = this.getDb();
    // ON DELETE CASCADE handles messages
    await db.runAsync('DELETE FROM conversations WHERE id = ?', [id]);
  }

  async getMessages(conversationId: string): Promise<Message[]> {
    const db = this.getDb();
    const rows = await db.getAllAsync<MessageRow>(
      'SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC',
      [conversationId],
    );
    return rows.map(this.rowToMessage);
  }

  private rowToConversation(row: ConversationRow): Conversation {
    return {
      id: row.id,
      title: row.title,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      compressionStatus: row.compression_status as CompressionStatus,
      approximateTokenCount: row.approximate_token_count,
    };
  }

  private rowToMessage(row: MessageRow): Message {
    return {
      id: row.id,
      conversationId: row.conversation_id,
      role: row.role as Message['role'],
      content: row.content,
      createdAt: row.created_at,
      metadata: row.metadata ? JSON.parse(row.metadata) : undefined,
    };
  }

  private async generateId(): Promise<string> {
    const random = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      `${Date.now()}-${Math.random()}`,
    );
    return random.slice(0, 24);
  }
}

// Raw SQLite row types
interface ConversationRow {
  id: string;
  title: string;
  created_at: number;
  updated_at: number;
  compression_status: string;
  approximate_token_count: number;
}

interface MessageRow {
  id: string;
  conversation_id: string;
  role: string;
  content: string;
  created_at: number;
  metadata: string | null;
}

export const conversationRepository = new ConversationRepository();
