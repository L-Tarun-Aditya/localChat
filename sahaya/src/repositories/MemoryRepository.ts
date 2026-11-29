// MemoryRepository — graph-oriented memory storage backed by SQLite.
// Graph semantics (nodes + relationships) are implemented relationally.
// The storage engine is hidden behind this interface — swap SQLite for a
// dedicated graph DB later without touching the rest of the application.

import * as SQLite from 'expo-sqlite';
import * as Crypto from 'expo-crypto';
import type { Memory, MemoryEntity, MemoryRelationship, MemoryType, MemoryStatus } from '../types';
import { appConfig } from '../config/appConfig';
import { createAppError } from '../utils/errors';

export interface IMemoryRepository {
  initialize(): Promise<void>;
  createMemory(memory: Omit<Memory, 'id'>): Promise<Memory>;
  updateMemory(id: string, patch: Partial<Omit<Memory, 'id'>>): Promise<Memory | null>;
  deleteMemory(id: string): Promise<void>;
  getMemory(id: string): Promise<Memory | null>;
  getAllMemories(): Promise<Memory[]>;
  getActiveMemories(): Promise<Memory[]>;
  findRelatedMemories(entities: string[], limit?: number): Promise<Memory[]>;
  searchMemories(query: string, limit?: number): Promise<Memory[]>;
  markUsed(id: string): Promise<void>;
  getStaleMemories(staleDaysThreshold: number): Promise<Memory[]>;
}

export class MemoryRepository implements IMemoryRepository {
  private db: SQLite.SQLiteDatabase | null = null;

  async initialize(): Promise<void> {
    try {
      this.db = await SQLite.openDatabaseAsync(appConfig.storage.databaseName);
      await this.createSchema();
    } catch (err) {
      throw createAppError('DATABASE_ERROR', 'Failed to initialize memory database.', false, err);
    }
  }

  private getDb(): SQLite.SQLiteDatabase {
    if (!this.db) throw createAppError('DATABASE_ERROR', 'Memory database not initialized.', false);
    return this.db;
  }

  private async createSchema(): Promise<void> {
    const db = this.getDb();
    await db.execAsync(`
      PRAGMA journal_mode = WAL;

      -- Memory nodes (graph vertices)
      CREATE TABLE IF NOT EXISTS memories (
        id TEXT PRIMARY KEY NOT NULL,
        content TEXT NOT NULL,
        type TEXT NOT NULL,
        confidence REAL NOT NULL DEFAULT 0.0,
        source_conversation_id TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        last_used_at INTEGER NOT NULL,
        status TEXT NOT NULL DEFAULT 'active'
      );

      -- Entities attached to a memory (named entities found in the content)
      CREATE TABLE IF NOT EXISTS memory_entities (
        id TEXT PRIMARY KEY NOT NULL,
        memory_id TEXT NOT NULL,
        name TEXT NOT NULL,
        type TEXT NOT NULL,
        FOREIGN KEY (memory_id) REFERENCES memories(id) ON DELETE CASCADE
      );

      -- Graph relationships between memories
      CREATE TABLE IF NOT EXISTS memory_relationships (
        id TEXT PRIMARY KEY NOT NULL,
        memory_id TEXT NOT NULL,
        subject TEXT NOT NULL,
        predicate TEXT NOT NULL,
        object TEXT NOT NULL,
        FOREIGN KEY (memory_id) REFERENCES memories(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_memories_status ON memories(status);
      CREATE INDEX IF NOT EXISTS idx_memories_last_used ON memories(last_used_at);
      CREATE INDEX IF NOT EXISTS idx_memory_entities_name ON memory_entities(name);
      CREATE INDEX IF NOT EXISTS idx_memory_entities_memory_id ON memory_entities(memory_id);
      CREATE INDEX IF NOT EXISTS idx_memory_relationships_memory_id ON memory_relationships(memory_id);
    `);
  }

  async createMemory(memory: Omit<Memory, 'id'>): Promise<Memory> {
    const db = this.getDb();
    const id = await this.generateId();
    const now = Date.now();

    const full: Memory = {
      ...memory,
      id,
      createdAt: memory.createdAt ?? now,
      updatedAt: memory.updatedAt ?? now,
      lastUsedAt: memory.lastUsedAt ?? now,
    };

    await db.runAsync(
      `INSERT INTO memories
         (id, content, type, confidence, source_conversation_id,
          created_at, updated_at, last_used_at, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        full.id,
        full.content,
        full.type,
        full.confidence,
        full.sourceConversationId,
        full.createdAt,
        full.updatedAt,
        full.lastUsedAt,
        full.status,
      ],
    );

    await this.saveEntities(full.id, full.entities);
    await this.saveRelationships(full.id, full.relationships);

    return full;
  }

  async updateMemory(
    id: string,
    patch: Partial<Omit<Memory, 'id'>>,
  ): Promise<Memory | null> {
    const db = this.getDb();
    const existing = await this.getMemory(id);
    if (!existing) return null;

    const updated: Memory = {
      ...existing,
      ...patch,
      id,
      updatedAt: Date.now(),
    };

    await db.runAsync(
      `UPDATE memories
       SET content = ?, type = ?, confidence = ?, source_conversation_id = ?,
           updated_at = ?, last_used_at = ?, status = ?
       WHERE id = ?`,
      [
        updated.content,
        updated.type,
        updated.confidence,
        updated.sourceConversationId,
        updated.updatedAt,
        updated.lastUsedAt,
        updated.status,
        id,
      ],
    );

    if (patch.entities !== undefined) {
      await db.runAsync('DELETE FROM memory_entities WHERE memory_id = ?', [id]);
      await this.saveEntities(id, updated.entities);
    }

    if (patch.relationships !== undefined) {
      await db.runAsync('DELETE FROM memory_relationships WHERE memory_id = ?', [id]);
      await this.saveRelationships(id, updated.relationships);
    }

    return updated;
  }

  async deleteMemory(id: string): Promise<void> {
    const db = this.getDb();
    // ON DELETE CASCADE removes entities and relationships
    await db.runAsync('DELETE FROM memories WHERE id = ?', [id]);
  }

  async getMemory(id: string): Promise<Memory | null> {
    const db = this.getDb();
    const row = await db.getFirstAsync<MemoryRow>(
      'SELECT * FROM memories WHERE id = ?',
      [id],
    );
    if (!row) return null;
    return this.rowToMemory(db, row);
  }

  async getAllMemories(): Promise<Memory[]> {
    const db = this.getDb();
    const rows = await db.getAllAsync<MemoryRow>(
      'SELECT * FROM memories ORDER BY last_used_at DESC',
    );
    return Promise.all(rows.map((r) => this.rowToMemory(db, r)));
  }

  async getActiveMemories(): Promise<Memory[]> {
    const db = this.getDb();
    const rows = await db.getAllAsync<MemoryRow>(
      "SELECT * FROM memories WHERE status = 'active' ORDER BY last_used_at DESC",
    );
    return Promise.all(rows.map((r) => this.rowToMemory(db, r)));
  }

  /**
   * Find memories that mention any of the given entity names.
   * Used by the retriever to surface relevant memories for a given message.
   */
  async findRelatedMemories(
    entities: string[],
    limit: number = appConfig.memory.maxRetrievedMemories,
  ): Promise<Memory[]> {
    if (entities.length === 0) return [];
    const db = this.getDb();

    const placeholders = entities.map(() => '?').join(', ');
    const rows = await db.getAllAsync<MemoryRow>(
      `SELECT DISTINCT m.* FROM memories m
       INNER JOIN memory_entities e ON e.memory_id = m.id
       WHERE m.status = 'active'
         AND LOWER(e.name) IN (${placeholders})
       ORDER BY m.last_used_at DESC
       LIMIT ?`,
      [...entities.map((e) => e.toLowerCase()), limit],
    );

    return Promise.all(rows.map((r) => this.rowToMemory(db, r)));
  }

  /**
   * Simple keyword search across memory content.
   * Not semantic — used as a fallback when entity matching returns nothing.
   */
  async searchMemories(
    query: string,
    limit: number = appConfig.memory.maxRetrievedMemories,
  ): Promise<Memory[]> {
    const db = this.getDb();
    const rows = await db.getAllAsync<MemoryRow>(
      `SELECT * FROM memories
       WHERE status = 'active' AND content LIKE ?
       ORDER BY last_used_at DESC
       LIMIT ?`,
      [`%${query}%`, limit],
    );
    return Promise.all(rows.map((r) => this.rowToMemory(db, r)));
  }

  async markUsed(id: string): Promise<void> {
    const db = this.getDb();
    await db.runAsync(
      'UPDATE memories SET last_used_at = ? WHERE id = ?',
      [Date.now(), id],
    );
  }

  async getStaleMemories(staleDaysThreshold: number): Promise<Memory[]> {
    const db = this.getDb();
    const cutoff = Date.now() - staleDaysThreshold * 24 * 60 * 60 * 1000;
    const rows = await db.getAllAsync<MemoryRow>(
      `SELECT * FROM memories
       WHERE status = 'active' AND last_used_at < ?
       ORDER BY last_used_at ASC`,
      [cutoff],
    );
    return Promise.all(rows.map((r) => this.rowToMemory(db, r)));
  }

  // ---------------------------------------------------------------------------
  // Private helpers
  // ---------------------------------------------------------------------------

  private async saveEntities(memoryId: string, entities: MemoryEntity[]): Promise<void> {
    const db = this.getDb();
    for (const entity of entities) {
      const id = await this.generateId();
      await db.runAsync(
        'INSERT INTO memory_entities (id, memory_id, name, type) VALUES (?, ?, ?, ?)',
        [id, memoryId, entity.name, entity.type],
      );
    }
  }

  private async saveRelationships(
    memoryId: string,
    relationships: MemoryRelationship[],
  ): Promise<void> {
    const db = this.getDb();
    for (const rel of relationships) {
      const id = await this.generateId();
      await db.runAsync(
        `INSERT INTO memory_relationships (id, memory_id, subject, predicate, object)
         VALUES (?, ?, ?, ?, ?)`,
        [id, memoryId, rel.subject, rel.predicate, rel.object],
      );
    }
  }

  private async rowToMemory(
    db: SQLite.SQLiteDatabase,
    row: MemoryRow,
  ): Promise<Memory> {
    const entities = await db.getAllAsync<EntityRow>(
      'SELECT name, type FROM memory_entities WHERE memory_id = ?',
      [row.id],
    );
    const relationships = await db.getAllAsync<RelationshipRow>(
      'SELECT subject, predicate, object FROM memory_relationships WHERE memory_id = ?',
      [row.id],
    );

    return {
      id: row.id,
      content: row.content,
      type: row.type as MemoryType,
      entities: entities.map((e) => ({ name: e.name, type: e.type })),
      relationships: relationships.map((r) => ({
        subject: r.subject,
        predicate: r.predicate,
        object: r.object,
      })),
      confidence: row.confidence,
      sourceConversationId: row.source_conversation_id,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      lastUsedAt: row.last_used_at,
      status: row.status as MemoryStatus,
    };
  }

  private async generateId(): Promise<string> {
    const random = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      `mem-${Date.now()}-${Math.random()}`,
    );
    return random.slice(0, 24);
  }
}

// Raw SQLite row types
interface MemoryRow {
  id: string;
  content: string;
  type: string;
  confidence: number;
  source_conversation_id: string | null;
  created_at: number;
  updated_at: number;
  last_used_at: number;
  status: string;
}

interface EntityRow {
  name: string;
  type: string;
}

interface RelationshipRow {
  subject: string;
  predicate: string;
  object: string;
}

export const memoryRepository = new MemoryRepository();
