import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

/**
 * Embedded document store.
 *
 * The repository has no database service available and the sandbox runs Node 20,
 * so persistence is an atomic JSON file written on every mutation. The data model
 * below is intentionally relational (foreign keys by id, indexed lookups) so the
 * repository layer can be swapped for SQL without touching route code.
 */
const TABLES = [
  'users',
  'authSessions',
  'passwordResets',
  'profiles',
  'conversations',
  'messages',
  'corrections',
  'vocabulary',
];

export class Store {
  constructor(file = ':memory:') {
    this.file = file;
    this.data = Object.fromEntries(TABLES.map((t) => [t, []]));
    this.load();
  }

  load() {
    if (!this.file || this.file === ':memory:') return;
    try {
      const parsed = JSON.parse(fs.readFileSync(this.file, 'utf8'));
      for (const table of TABLES) {
        if (Array.isArray(parsed[table])) this.data[table] = parsed[table];
      }
    } catch (err) {
      if (err.code !== 'ENOENT') console.error('[store] could not read database file:', err.message);
    }
  }

  persist() {
    if (!this.file || this.file === ':memory:') return;
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = `${this.file}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.data));
    fs.renameSync(tmp, this.file);
  }

  all(table) {
    return this.data[table];
  }

  find(table, predicate) {
    return this.data[table].filter(predicate);
  }

  findOne(table, predicate) {
    return this.data[table].find(predicate) ?? null;
  }

  get(table, id) {
    if (!id) return null;
    return this.data[table].find((row) => row.id === id) ?? null;
  }

  insert(table, record) {
    const row = {
      id: record.id ?? crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      ...record,
    };
    this.data[table].push(row);
    this.persist();
    return row;
  }

  update(table, id, patch) {
    const row = this.get(table, id);
    if (!row) return null;
    Object.assign(row, patch, { updatedAt: new Date().toISOString() });
    this.persist();
    return row;
  }

  remove(table, id) {
    const before = this.data[table].length;
    this.data[table] = this.data[table].filter((row) => row.id !== id);
    if (this.data[table].length !== before) this.persist();
    return before !== this.data[table].length;
  }

  removeWhere(table, predicate) {
    const before = this.data[table].length;
    this.data[table] = this.data[table].filter((row) => !predicate(row));
    if (this.data[table].length !== before) this.persist();
    return before - this.data[table].length;
  }
}

const iso = (value) => new Date(value).toISOString();
const dayKey = (value) => iso(value).slice(0, 10);

export function createRepos(store) {
  const users = {
    byEmail(email) {
      const needle = String(email).trim().toLowerCase();
      return store.findOne('users', (u) => u.email === needle);
    },
    byId(id) {
      return store.get('users', id);
    },
    create({ email, passwordHash, displayName }) {
      return store.insert('users', {
        email: String(email).trim().toLowerCase(),
        passwordHash,
        displayName: String(displayName).trim(),
        emailVerified: false,
        plan: 'free',
        subscriptionStatus: 'none',
        practiceSecondsUsed: 0,
      });
    },
    update(id, patch) {
      return store.update('users', id, patch);
    },
  };

  const sessions = {
    create({ userId, tokenHash, expiresAt, userAgent }) {
      return store.insert('authSessions', { userId, tokenHash, expiresAt, userAgent: userAgent ?? '' });
    },
    byTokenHash(tokenHash) {
      const row = store.findOne('authSessions', (s) => s.tokenHash === tokenHash);
      if (!row) return null;
      if (new Date(row.expiresAt).getTime() < Date.now()) {
        store.remove('authSessions', row.id);
        return null;
      }
      return row;
    },
    remove(id) {
      return store.remove('authSessions', id);
    },
    removeForUser(userId) {
      return store.removeWhere('authSessions', (s) => s.userId === userId);
    },
  };

  const resets = {
    create({ userId, tokenHash, expiresAt }) {
      return store.insert('passwordResets', { userId, tokenHash, expiresAt, usedAt: null });
    },
    byTokenHash(tokenHash) {
      const row = store.findOne('passwordResets', (r) => r.tokenHash === tokenHash);
      if (!row || row.usedAt) return null;
      if (new Date(row.expiresAt).getTime() < Date.now()) return null;
      return row;
    },
    consume(id) {
      return store.update('passwordResets', id, { usedAt: new Date().toISOString() });
    },
    removeForUser(userId) {
      return store.removeWhere('passwordResets', (r) => r.userId === userId);
    },
  };

  const profiles = {
    forUser(userId) {
      return store.findOne('profiles', (p) => p.userId === userId);
    },
    ensure(userId) {
      const existing = profiles.forUser(userId);
      if (existing) return existing;
      return store.insert('profiles', {
        userId,
        explanationLanguage: 'en',
        targetLanguage: 'es',
        level: 'complete-beginner',
        goal: 'everyday',
        personality: 'friendly',
        correctionPreference: 'gentle',
        dailyGoalMinutes: 10,
        notifyEmail: false,
        notifyPractice: true,
        transcriptConsent: false,
        onboardedAt: null,
      });
    },
    update(userId, patch) {
      const row = profiles.ensure(userId);
      return store.update('profiles', row.id, patch);
    },
  };

  const conversations = {
    create(record) {
      return store.insert('conversations', {
        status: 'active',
        endedAt: null,
        durationSeconds: 0,
        turnCount: 0,
        ...record,
      });
    },
    byId(id, userId) {
      const row = store.get('conversations', id);
      if (!row || row.userId !== userId) return null;
      return row;
    },
    list(userId, limit = 10) {
      return store
        .find('conversations', (c) => c.userId === userId)
        .sort((a, b) => new Date(b.startedAt) - new Date(a.startedAt))
        .slice(0, limit);
    },
    end(id, userId, patch) {
      const row = conversations.byId(id, userId);
      if (!row) return null;
      return store.update('conversations', row.id, {
        status: 'ended',
        endedAt: patch.endedAt ?? new Date().toISOString(),
        ...patch,
      });
    },
    activeFor(userId) {
      return store.findOne('conversations', (c) => c.userId === userId && c.status === 'active');
    },
  };

  const messages = {
    add({ conversationId, userId, role, text, translation, meta }) {
      return store.insert('messages', {
        conversationId,
        userId,
        role,
        text: String(text ?? ''),
        translation: String(translation ?? ''),
        meta: meta ?? {},
      });
    },
    list(conversationId) {
      return store
        .find('messages', (m) => m.conversationId === conversationId)
        .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    },
    removeForConversation(conversationId) {
      return store.removeWhere('messages', (m) => m.conversationId === conversationId);
    },
  };

  const corrections = {
    add(record) {
      return store.insert('corrections', { practisedAt: null, ...record });
    },
    forConversation(conversationId) {
      return store.find('corrections', (c) => c.conversationId === conversationId);
    },
    listForUser(userId, limit = 50) {
      return store
        .find('corrections', (c) => c.userId === userId)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, limit);
    },
    markPractised(id, userId) {
      const row = store.findOne('corrections', (c) => c.id === id && c.userId === userId);
      if (!row) return null;
      return store.update('corrections', row.id, { practisedAt: new Date().toISOString() });
    },
  };

  const vocabulary = {
    list(userId, { q = '', language = '', status = '' } = {}) {
      const needle = q.trim().toLowerCase();
      return store
        .find('vocabulary', (v) => {
          if (v.userId !== userId) return false;
          if (language && v.language !== language) return false;
          if (status && v.status !== status) return false;
          if (!needle) return true;
          return [v.term, v.meaning, v.translation, v.example]
            .filter(Boolean)
            .some((field) => String(field).toLowerCase().includes(needle));
        })
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    },
    create(userId, record) {
      const duplicate = store.findOne(
        'vocabulary',
        (v) => v.userId === userId && v.term.toLowerCase() === String(record.term).trim().toLowerCase(),
      );
      if (duplicate) return { duplicate: true, entry: duplicate };
      const entry = store.insert('vocabulary', {
        userId,
        term: String(record.term).trim(),
        meaning: String(record.meaning ?? '').trim(),
        translation: String(record.translation ?? '').trim(),
        example: String(record.example ?? '').trim(),
        language: record.language,
        pronunciation: String(record.pronunciation ?? '').trim(),
        status: 'learning',
        source: record.source ?? 'manual',
      });
      return { duplicate: false, entry };
    },
    update(id, userId, patch) {
      const row = store.findOne('vocabulary', (v) => v.id === id && v.userId === userId);
      if (!row) return null;
      return store.update('vocabulary', row.id, patch);
    },
    remove(id, userId) {
      return store.removeWhere('vocabulary', (v) => v.id === id && v.userId === userId) > 0;
    },
    count(userId) {
      return store.find('vocabulary', (v) => v.userId === userId).length;
    },
  };

  const stats = {
    overview(userId) {
      const ended = store
        .find('conversations', (c) => c.userId === userId && c.status === 'ended')
        .sort((a, b) => new Date(a.startedAt) - new Date(b.startedAt));
      const all = store.find('conversations', (c) => c.userId === userId);
      const vocab = store.find('vocabulary', (v) => v.userId === userId);
      const corr = store.find('corrections', (c) => c.userId === userId);

      const totalSeconds = ended.reduce((sum, c) => sum + (c.durationSeconds || 0), 0);

      const days = [];
      for (let i = 6; i >= 0; i -= 1) {
        const date = new Date();
        date.setUTCHours(0, 0, 0, 0);
        date.setUTCDate(date.getUTCDate() - i);
        const key = dayKey(date);
        const sameDay = ended.filter((c) => dayKey(c.startedAt) === key);
        days.push({
          date: key,
          seconds: sameDay.reduce((sum, c) => sum + (c.durationSeconds || 0), 0),
          sessions: sameDay.length,
        });
      }

      const todayKey = dayKey(new Date());
      const todaySeconds = ended
        .filter((c) => dayKey(c.startedAt) === todayKey)
        .reduce((sum, c) => sum + (c.durationSeconds || 0), 0);

      const topicCounts = new Map();
      for (const c of ended) {
        const label = c.topicLabel || c.topic || 'General practice';
        topicCounts.set(label, (topicCounts.get(label) || 0) + 1);
      }
      const topics = [...topicCounts.entries()]
        .map(([label, count]) => ({ label, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 6);

      const reasonCounts = new Map();
      for (const c of corr) {
        const key = c.reason || 'natural';
        const bucket = reasonCounts.get(key) || { reason: key, count: 0, example: c.said, better: c.better };
        bucket.count += 1;
        reasonCounts.set(key, bucket);
      }

      return {
        totalSeconds,
        sessionCount: ended.length,
        vocabularyCount: vocab.length,
        familiarCount: vocab.filter((v) => v.status === 'familiar').length,
        correctionCount: corr.length,
        correctionsPractised: corr.filter((c) => c.practisedAt).length,
        todaySeconds,
        weekSeconds: days.reduce((sum, d) => sum + d.seconds, 0),
        weekly: days,
        topics,
        recurringMistakes: [...reasonCounts.values()].sort((a, b) => b.count - a.count).slice(0, 5),
        recentSessions: all
          .filter((c) => c.status === 'ended')
          .sort((a, b) => new Date(b.startedAt) - new Date(a.startedAt))
          .slice(0, 6)
          .map((c) => ({
            id: c.id,
            topicLabel: c.topicLabel || c.topic,
            targetLanguage: c.targetLanguage,
            durationSeconds: c.durationSeconds,
            startedAt: c.startedAt,
            turnCount: c.turnCount,
            mode: c.mode,
          })),
      };
    },
  };

  function deleteUserData(userId) {
    for (const table of ['authSessions', 'passwordResets', 'profiles', 'conversations', 'messages', 'corrections', 'vocabulary']) {
      store.removeWhere(table, (row) => row.userId === userId);
    }
    store.remove('users', userId);
  }

  return { store, users, sessions, resets, profiles, conversations, messages, corrections, vocabulary, stats, deleteUserData };
}
