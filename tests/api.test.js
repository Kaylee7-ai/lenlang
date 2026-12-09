import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';

import { createApp } from '../server/index.js';

const PASSWORD = 'Str0ngPassw0rd!';
let server;
let base;
let tmpDir;

function jarFrom(response) {
  const raw = response.headers.getSetCookie?.() ?? [];
  return raw.map((cookie) => cookie.split(';')[0]).join('; ');
}

async function call(pathname, { method = 'GET', body, cookie } = {}) {
  const response = await fetch(`${base}/api${pathname}`, {
    method,
    headers: {
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { status: response.status, data, cookie: jarFrom(response) };
}

async function register(email, displayName = 'Test Learner') {
  const result = await call('/auth/register', {
    method: 'POST',
    body: { displayName, email, password: PASSWORD, passwordConfirm: PASSWORD },
  });
  assert.equal(result.status, 201, `register failed: ${JSON.stringify(result.data)}`);
  return { ...result, email };
}

async function onboard(cookie, overrides = {}) {
  const result = await call('/onboarding', {
    method: 'POST',
    cookie,
    body: {
      explanationLanguage: 'en',
      targetLanguage: 'es',
      level: 'beginner',
      goal: 'everyday',
      personality: 'friendly',
      ...overrides,
    },
  });
  assert.equal(result.status, 200, `onboarding failed: ${JSON.stringify(result.data)}`);
  return result.data;
}

before(async () => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lenlang-test-'));
  const { app } = createApp({ dataFile: path.join(tmpDir, 'app.json') });
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server.closeAllConnections?.();
  await new Promise((resolve) => server.close(resolve));
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('health and catalog expose real configuration state', async () => {
  const health = await call('/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.ok, true);

  const catalog = await call('/catalog');
  assert.equal(catalog.status, 200);
  assert.ok(catalog.data.languages.length >= 8);
  assert.ok(catalog.data.levels.length === 6);
  assert.ok(catalog.data.goals.length >= 8);
  assert.deepEqual(
    catalog.data.personalities.map((p) => p.id).sort(),
    ['coach', 'curious', 'friendly', 'funny'],
  );
  assert.ok(['demo', 'live'].includes(catalog.data.voice.mode));
});

test('private routes require a session', async () => {
  for (const route of ['/auth/me', '/progress', '/vocabulary', '/voice/config']) {
    const result = await call(route);
    assert.equal(result.status, 401, `${route} should reject anonymous access`);
  }
});

test('registration validates input and refuses duplicates', async () => {
  const weak = await call('/auth/register', {
    method: 'POST',
    body: { displayName: 'A', email: 'nope', password: 'short', passwordConfirm: 'other' },
  });
  assert.equal(weak.status, 422);
  assert.ok(weak.data.fields.displayName);
  assert.ok(weak.data.fields.email);
  assert.ok(weak.data.fields.password);

  const account = await register('duplicate@example.com');
  assert.ok(account.cookie.includes('lenlang_session') || account.cookie.includes('session'));

  const again = await call('/auth/register', {
    method: 'POST',
    body: { displayName: 'Copy Cat', email: 'duplicate@example.com', password: PASSWORD, passwordConfirm: PASSWORD },
  });
  assert.equal(again.status, 409);
});

test('session cannot start before onboarding, and onboarding persists selections', async () => {
  const account = await register('onboarding@example.com', 'Rosa');

  const blocked = await call('/voice/session', { method: 'POST', cookie: account.cookie, body: {} });
  assert.equal(blocked.status, 409);
  assert.equal(blocked.data.error, 'onboarding_incomplete');

  const invalid = await call('/onboarding', {
    method: 'POST',
    cookie: account.cookie,
    body: { targetLanguage: 'es' },
  });
  assert.equal(invalid.status, 422);

  const profile = await onboard(account.cookie);
  assert.equal(profile.profile.targetLanguage, 'es');
  assert.equal(profile.profile.targetLanguageName.length > 0, true);
  assert.ok(profile.profile.onboardedAt);

  const me = await call('/auth/me', { cookie: account.cookie });
  assert.equal(me.status, 200);
  assert.equal(me.data.profile.level, 'beginner');
  assert.equal(me.data.profile.personality, 'friendly');
  assert.equal(me.data.user.email, 'onboarding@example.com');
  assert.equal(me.data.user.passwordHash, undefined, 'password hash must never be serialised');
});

test('a demo voice session runs turns, records a correction and saves progress', async () => {
  const account = await register('session@example.com', 'Mateo');
  await onboard(account.cookie);

  const started = await call('/voice/session', { method: 'POST', cookie: account.cookie, body: {} });
  assert.equal(started.status, 201, JSON.stringify(started.data));
  assert.equal(started.data.mode, 'demo');
  assert.ok(started.data.opening.text.length > 0);
  assert.equal(started.data.live, null);

  const conversationId = started.data.conversationId;
  const turn = await call('/voice/turn', {
    method: 'POST',
    cookie: account.cookie,
    body: { conversationId, text: 'Hola, yo soy muy feliz hoy' },
  });
  assert.equal(turn.status, 200, JSON.stringify(turn.data));
  assert.ok(turn.data.reply.text.length > 0);
  assert.equal(turn.data.turnCount, 1);
  assert.ok(turn.data.correction === null || typeof turn.data.correction === 'object');
  assert.equal(typeof turn.data.deferredCorrections, 'boolean');

  const foreign = await call('/voice/turn', {
    method: 'POST',
    cookie: (await register('intruder@example.com')).cookie,
    body: { conversationId, text: 'hello' },
  });
  assert.equal(foreign.status, 404, 'another account must not reach this conversation');

  const ended = await call('/voice/end', { method: 'POST', cookie: account.cookie, body: { conversationId } });
  assert.equal(ended.status, 200, JSON.stringify(ended.data));
  assert.equal(ended.data.session.id, conversationId);
  assert.ok(ended.data.closing && ended.data.closing.text.length > 0);
  assert.ok(Array.isArray(ended.data.corrections));
  assert.equal(ended.data.savedTranscript, false, 'transcripts are not stored without consent');

  const closed = await call('/voice/turn', { method: 'POST', cookie: account.cookie, body: { conversationId, text: 'still there?' } });
  assert.equal(closed.status, 409);

  const progress = await call('/progress', { cookie: account.cookie });
  assert.equal(progress.status, 200);
  assert.equal(progress.data.overview.sessionCount, 1);
  assert.equal(progress.data.overview.recentSessions.length, 1);
  assert.equal(progress.data.overview.recentSessions[0].topicLabel.length > 0, true);
  assert.ok(progress.data.allowance.usedTodaySeconds >= 0);
  assert.ok(Array.isArray(progress.data.overview.weekly));
  assert.equal(progress.data.overview.weekly.length, 7);
});

test('vocabulary CRUD is scoped to the signed-in learner', async () => {
  const owner = await register('vocab@example.com');
  await onboard(owner.cookie);
  const other = await register('vocab-other@example.com');

  const created = await call('/vocabulary', {
    method: 'POST',
    cookie: owner.cookie,
    body: { term: 'sobremesa', meaning: 'after-meal conversation', translation: 'table talk', example: 'Nos quedamos de sobremesa.' },
  });
  assert.equal(created.status, 201, JSON.stringify(created.data));
  const entryId = created.data.entry.id;
  assert.equal(created.data.entry.status, 'learning');

  const duplicate = await call('/vocabulary', {
    method: 'POST',
    cookie: owner.cookie,
    body: { term: 'sobremesa' },
  });
  assert.equal(duplicate.status, 409);

  const invalid = await call('/vocabulary', { method: 'POST', cookie: owner.cookie, body: { term: '   ' } });
  assert.equal(invalid.status, 422);

  const otherPatch = await call(`/vocabulary/${entryId}`, {
    method: 'PATCH',
    cookie: other.cookie,
    body: { status: 'familiar' },
  });
  assert.equal(otherPatch.status, 404, 'entries must not be writable by another account');

  const otherDelete = await call(`/vocabulary/${entryId}`, { method: 'DELETE', cookie: other.cookie });
  assert.equal(otherDelete.status, 404);

  const listedForOther = await call('/vocabulary', { cookie: other.cookie });
  assert.equal(listedForOther.data.entries.length, 0);

  const familiar = await call(`/vocabulary/${entryId}`, { method: 'PATCH', cookie: owner.cookie, body: { status: 'familiar' } });
  assert.equal(familiar.status, 200);
  assert.equal(familiar.data.entry.status, 'familiar');

  const searched = await call('/vocabulary?q=sobre', { cookie: owner.cookie });
  assert.equal(searched.data.entries.length, 1);

  const progress = await call('/progress', { cookie: owner.cookie });
  assert.equal(progress.data.overview.vocabularyCount, 1);
  assert.equal(progress.data.overview.familiarCount, 1);

  const removed = await call(`/vocabulary/${entryId}`, { method: 'DELETE', cookie: owner.cookie });
  assert.equal(removed.status, 200);
  const after = await call('/vocabulary', { cookie: owner.cookie });
  assert.equal(after.data.entries.length, 0);
});

test('profile settings persist across sign out and back in', async () => {
  const account = await register('settings@example.com', 'Nina');
  await onboard(account.cookie);

  const patched = await call('/profile', {
    method: 'PATCH',
    cookie: account.cookie,
    body: {
      displayName: 'Nina P',
      targetLanguage: 'fr',
      level: 'intermediate',
      personality: 'curious',
      correctionPreference: 'afterwards',
      dailyGoalMinutes: 20,
      notifyPractice: true,
      transcriptConsent: true,
    },
  });
  assert.equal(patched.status, 200, JSON.stringify(patched.data));
  assert.equal(patched.data.user.displayName, 'Nina P');

  const bad = await call('/profile', { method: 'PATCH', cookie: account.cookie, body: { dailyGoalMinutes: 500 } });
  assert.equal(bad.status, 422);

  const logout = await call('/auth/logout', { method: 'POST', cookie: account.cookie });
  assert.equal(logout.status, 200);
  const afterLogout = await call('/auth/me', { cookie: account.cookie });
  assert.equal(afterLogout.status, 401, 'the old session cookie must be invalidated');

  const login = await call('/auth/login', {
    method: 'POST',
    body: { email: account.email, password: PASSWORD },
  });
  assert.equal(login.status, 200);
  const me = await call('/auth/me', { cookie: login.cookie });
  assert.equal(me.data.profile.targetLanguage, 'fr');
  assert.equal(me.data.profile.level, 'intermediate');
  assert.equal(me.data.profile.correctionPreference, 'afterwards');
  assert.equal(me.data.profile.dailyGoalMinutes, 20);
  assert.equal(me.data.profile.transcriptConsent, true);
  assert.equal(me.data.user.displayName, 'Nina P');

  const wrongPassword = await call('/auth/password', {
    method: 'POST',
    cookie: login.cookie,
    body: { currentPassword: 'WrongPass123', password: 'An0therPassw0rd' },
  });
  assert.equal(wrongPassword.status, 403);
});

test('password recovery issues a single-use reset token', async () => {
  const account = await register('recover@example.com');

  const recover = await call('/auth/recover', { method: 'POST', body: { email: account.email } });
  assert.equal(recover.status, 200);
  assert.ok(recover.data.resetToken, 'development delivery must return the token instead of pretending to send mail');

  const unknown = await call('/auth/recover', { method: 'POST', body: { email: 'nobody@example.com' } });
  assert.equal(unknown.status, 200);
  assert.equal(unknown.data.resetToken, undefined, 'unknown emails must not reveal account existence');

  const reset = await call('/auth/reset', {
    method: 'POST',
    body: { token: recover.data.resetToken, password: 'BrandNewPass1', passwordConfirm: 'BrandNewPass1' },
  });
  assert.equal(reset.status, 200, JSON.stringify(reset.data));

  const reuse = await call('/auth/reset', {
    method: 'POST',
    body: { token: recover.data.resetToken, password: 'BrandNewPass1', passwordConfirm: 'BrandNewPass1' },
  });
  assert.equal(reuse.status, 400, 'reset tokens are single use');

  const oldPassword = await call('/auth/login', { method: 'POST', body: { email: account.email, password: PASSWORD } });
  assert.equal(oldPassword.status, 401);

  const newPassword = await call('/auth/login', { method: 'POST', body: { email: account.email, password: 'BrandNewPass1' } });
  assert.equal(newPassword.status, 200);
});

test('account deletion removes the learner and their records', async () => {
  const account = await register('delete-me@example.com');
  await onboard(account.cookie);
  await call('/vocabulary', { method: 'POST', cookie: account.cookie, body: { term: 'hola' } });

  const deleted = await call('/account', { method: 'DELETE', cookie: account.cookie });
  assert.equal(deleted.status, 200);

  const me = await call('/auth/me', { cookie: account.cookie });
  assert.equal(me.status, 401);

  const relogin = await call('/auth/login', { method: 'POST', body: { email: account.email, password: PASSWORD } });
  assert.equal(relogin.status, 401, 'a deleted account must not be able to sign in');
});

test('cross-origin writes are rejected', async () => {
  const response = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' },
    body: JSON.stringify({ email: 'x@example.com', password: PASSWORD }),
  });
  assert.equal(response.status, 403);
});
