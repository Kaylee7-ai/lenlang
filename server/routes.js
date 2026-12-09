import express from 'express';
import crypto from 'node:crypto';
import {
  clearSessionCookie,
  clientIp,
  hashPassword,
  hashToken,
  isEmail,
  newSessionToken,
  passwordProblems,
  rateLimit,
  requireAuth,
  SESSION_COOKIE,
  readCookie,
  setSessionCookie,
  verifyPassword,
} from './auth.js';
import {
  CORRECTION_PREFERENCES,
  EXPLANATION_LANGUAGES,
  GOALS,
  LANGUAGE_BY_CODE,
  LEVELS,
  LANGUAGES,
  PERSONALITIES,
  PERSONALITY_BY_ID,
  LEVEL_BY_ID,
  GOAL_BY_ID,
} from '../shared/catalog.js';
import { buildClosing, buildOpening, buildReply, findCorrection, hasScript } from './demo/engine.js';
import { mintEphemeralToken, publicProviderInfo } from './voice/provider.js';

const MAX_SESSION_SECONDS = Number(process.env.MAX_SESSION_SECONDS || 600);
const FREE_DAILY_SECONDS = Number(process.env.FREE_DAILY_SECONDS || 900);

const ids = (list) => list.map((item) => item.id);
const codes = (list) => list.map((item) => item.code ?? item.id);
const VALID = {
  language: new Set(codes(LANGUAGES)),
  explanationLanguage: new Set(codes(EXPLANATION_LANGUAGES)),
  level: new Set(ids(LEVELS)),
  goal: new Set(ids(GOALS)),
  personality: new Set(ids(PERSONALITIES)),
  correctionPreference: new Set(ids(CORRECTION_PREFERENCES)),
};

function fail(res, status, error, message, extra = {}) {
  return res.status(status).json({ error, message, ...extra });
}

function publicUser(user) {
  return {
    id: user.id,
    displayName: user.displayName,
    email: user.email,
    emailVerified: Boolean(user.emailVerified),
    plan: user.plan,
    subscriptionStatus: user.subscriptionStatus,
    createdAt: user.createdAt,
  };
}

function publicProfile(profile) {
  return {
    explanationLanguage: profile.explanationLanguage,
    targetLanguage: profile.targetLanguage,
    level: profile.level,
    goal: profile.goal,
    personality: profile.personality,
    correctionPreference: profile.correctionPreference,
    dailyGoalMinutes: profile.dailyGoalMinutes,
    notifyEmail: Boolean(profile.notifyEmail),
    notifyPractice: Boolean(profile.notifyPractice),
    transcriptConsent: Boolean(profile.transcriptConsent),
    onboardedAt: profile.onboardedAt,
    targetLanguageName: LANGUAGE_BY_CODE[profile.targetLanguage]?.name ?? profile.targetLanguage,
    explanationLanguageName: LANGUAGE_BY_CODE[profile.explanationLanguage]?.name ?? profile.explanationLanguage,
    levelName: LEVEL_BY_ID[profile.level]?.name ?? profile.level,
    goalName: GOAL_BY_ID[profile.goal]?.name ?? profile.goal,
    personalityName: PERSONALITY_BY_ID[profile.personality]?.name ?? profile.personality,
  };
}

function allowanceFor(repos, userId) {
  const overview = repos.stats.overview(userId);
  const usedToday = overview.todaySeconds;
  return {
    dailySeconds: FREE_DAILY_SECONDS,
    usedTodaySeconds: usedToday,
    remainingSeconds: Math.max(0, FREE_DAILY_SECONDS - usedToday),
    maxSessionSeconds: MAX_SESSION_SECONDS,
  };
}

function dayKeyOf(value) {
  return new Date(value).toISOString().slice(0, 10);
}

export function createApi(repos, { mailConfigured = Boolean(process.env.SMTP_URL) } = {}) {
  const api = express.Router();
  const auth = requireAuth(repos);

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    key: (req) => `auth:${clientIp(req)}`,
    message: 'Too many sign-in attempts. Please wait a few minutes and try again.',
  });
  const recoverLimiter = rateLimit({
    windowMs: 30 * 60 * 1000,
    max: 6,
    key: (req) => `recover:${clientIp(req)}`,
    message: 'Too many recovery requests. Please try again later.',
  });
  const sessionLimiter = rateLimit({
    windowMs: 10 * 60 * 1000,
    max: 25,
    key: (req) => `voice:${req.user?.id ?? clientIp(req)}`,
    message: 'You started several sessions very quickly. Please wait a moment.',
  });
  const turnLimiter = rateLimit({
    windowMs: 5 * 60 * 1000,
    max: 120,
    key: (req) => `turn:${req.user?.id ?? clientIp(req)}`,
    message: 'Too many conversation turns in a short time. Please slow down.',
  });

  api.get('/health', (_req, res) => {
    res.json({ ok: true, voice: publicProviderInfo().mode, time: new Date().toISOString() });
  });

  api.get('/catalog', (_req, res) => {
    res.json({
      languages: LANGUAGES,
      explanationLanguages: EXPLANATION_LANGUAGES,
      levels: LEVELS,
      goals: GOALS,
      personalities: PERSONALITIES,
      correctionPreferences: CORRECTION_PREFERENCES,
      voice: publicProviderInfo(),
    });
  });

  // ---------------------------------------------------------------- auth
  api.post('/auth/register', authLimiter, (req, res) => {
    const displayName = String(req.body?.displayName ?? '').trim();
    const email = String(req.body?.email ?? '').trim();
    const password = String(req.body?.password ?? '');
    const passwordConfirm = String(req.body?.passwordConfirm ?? '');

    const fieldErrors = {};
    if (displayName.length < 2 || displayName.length > 40) fieldErrors.displayName = 'Use a name between 2 and 40 characters.';
    if (!isEmail(email)) fieldErrors.email = 'Enter a valid email address.';
    const pwProblems = passwordProblems(password);
    if (pwProblems.length) fieldErrors.password = pwProblems.join(' ');
    if (password !== passwordConfirm) fieldErrors.passwordConfirm = 'The two passwords do not match.';
    if (Object.keys(fieldErrors).length) {
      return fail(res, 422, 'validation_failed', 'Please fix the highlighted fields.', { fields: fieldErrors });
    }

    if (repos.users.byEmail(email)) {
      return fail(res, 409, 'email_taken', 'An account with that email already exists. Try signing in instead.', {
        fields: { email: 'This email is already registered.' },
      });
    }

    const user = repos.users.create({ email, displayName, passwordHash: hashPassword(password) });
    const profile = repos.profiles.ensure(user.id);
    const { token, tokenHash } = newSessionToken();
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    repos.sessions.create({ userId: user.id, tokenHash, expiresAt, userAgent: req.headers['user-agent'] ?? '' });
    setSessionCookie(res, token);

    return res.status(201).json({
      user: publicUser(user),
      profile: publicProfile(profile),
      allowance: allowanceFor(repos, user.id),
    });
  });

  api.post('/auth/login', authLimiter, (req, res) => {
    const email = String(req.body?.email ?? '').trim();
    const password = String(req.body?.password ?? '');
    if (!email || !password) return fail(res, 422, 'validation_failed', 'Enter your email and password.');

    const user = repos.users.byEmail(email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return fail(res, 401, 'invalid_credentials', 'Email or password is incorrect.');
    }

    const { token, tokenHash } = newSessionToken();
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    repos.sessions.create({ userId: user.id, tokenHash, expiresAt, userAgent: req.headers['user-agent'] ?? '' });
    setSessionCookie(res, token);
    const profile = repos.profiles.ensure(user.id);
    return res.json({ user: publicUser(user), profile: publicProfile(profile), allowance: allowanceFor(repos, user.id) });
  });

  api.post('/auth/logout', (req, res) => {
    const token = readCookie(req, SESSION_COOKIE);
    if (token) {
      const session = repos.sessions.byTokenHash(hashToken(token));
      if (session) repos.sessions.remove(session.id);
    }
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  api.get('/auth/me', auth, (req, res) => {
    res.json({
      user: publicUser(req.user),
      profile: publicProfile(req.profile),
      allowance: allowanceFor(repos, req.user.id),
      voice: publicProviderInfo(),
    });
  });

  api.post('/auth/recover', recoverLimiter, (req, res) => {
    const email = String(req.body?.email ?? '').trim();
    if (!isEmail(email)) return fail(res, 422, 'validation_failed', 'Enter a valid email address.', { fields: { email: 'Enter a valid email address.' } });

    const user = repos.users.byEmail(email);
    const generic = {
      message: 'If that email belongs to an account, a password reset link has been created.',
      emailDelivery: mailConfigured ? 'email' : 'not_configured',
    };

    if (!user) return res.json(generic);

    repos.resets.removeForUser(user.id);
    const { token, tokenHash } = newSessionToken();
    repos.resets.create({ userId: user.id, tokenHash, expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString() });

    if (!mailConfigured) {
      // No mail provider is configured, so the link is returned directly and the UI
      // labels it as a development delivery path instead of pretending to send mail.
      return res.json({ ...generic, resetToken: token, note: 'Email delivery is not configured in this deployment, so the reset link is shown here instead.' });
    }
    return res.json(generic);
  });

  api.post('/auth/reset', authLimiter, (req, res) => {
    const token = String(req.body?.token ?? '');
    const password = String(req.body?.password ?? '');
    const passwordConfirm = String(req.body?.passwordConfirm ?? '');
    const problems = passwordProblems(password);
    if (!token) return fail(res, 422, 'validation_failed', 'This reset link is incomplete.');
    if (problems.length) return fail(res, 422, 'validation_failed', problems.join(' '), { fields: { password: problems.join(' ') } });
    if (password !== passwordConfirm) {
      return fail(res, 422, 'validation_failed', 'The two passwords do not match.', { fields: { passwordConfirm: 'The two passwords do not match.' } });
    }

    const reset = repos.resets.byTokenHash(hashToken(token));
    if (!reset) return fail(res, 400, 'invalid_reset', 'This reset link is invalid or has expired. Request a new one.');
    const user = repos.users.byId(reset.userId);
    if (!user) return fail(res, 400, 'invalid_reset', 'This reset link is invalid or has expired. Request a new one.');

    repos.users.update(user.id, { passwordHash: hashPassword(password) });
    repos.resets.consume(reset.id);
    repos.sessions.removeForUser(user.id);
    const { token: sessionToken, tokenHash } = newSessionToken();
    repos.sessions.create({
      userId: user.id,
      tokenHash,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      userAgent: req.headers['user-agent'] ?? '',
    });
    setSessionCookie(res, sessionToken);
    return res.json({
      user: publicUser(user),
      profile: publicProfile(repos.profiles.ensure(user.id)),
      allowance: allowanceFor(repos, user.id),
    });
  });

  api.post('/auth/password', auth, (req, res) => {
    const current = String(req.body?.currentPassword ?? '');
    const next = String(req.body?.password ?? '');
    if (!verifyPassword(current, req.user.passwordHash)) {
      return fail(res, 403, 'invalid_credentials', 'Your current password is incorrect.', { fields: { currentPassword: 'Incorrect password.' } });
    }
    const problems = passwordProblems(next);
    if (problems.length) return fail(res, 422, 'validation_failed', problems.join(' '), { fields: { password: problems.join(' ') } });
    repos.users.update(req.user.id, { passwordHash: hashPassword(next) });
    return res.json({ ok: true });
  });

  // ------------------------------------------------------------- profile
  api.patch('/profile', auth, (req, res) => {
    const body = req.body ?? {};
    const patch = {};
    const fieldErrors = {};

    if (body.displayName !== undefined) {
      const name = String(body.displayName).trim();
      if (name.length < 2 || name.length > 40) fieldErrors.displayName = 'Use a name between 2 and 40 characters.';
      else patch.displayName = name;
    }
    for (const key of ['explanationLanguage', 'targetLanguage', 'level', 'goal', 'personality', 'correctionPreference']) {
      if (body[key] === undefined) continue;
      const value = String(body[key]);
      const set = key === 'targetLanguage' ? VALID.language : VALID[key];
      if (!set.has(value)) fieldErrors[key] = 'Choose one of the available options.';
      else patch[key] = value;
    }
    if (body.dailyGoalMinutes !== undefined) {
      const minutes = Number(body.dailyGoalMinutes);
      if (!Number.isFinite(minutes) || minutes < 5 || minutes > 60) fieldErrors.dailyGoalMinutes = 'Choose between 5 and 60 minutes.';
      else patch.dailyGoalMinutes = Math.round(minutes);
    }
    for (const key of ['notifyEmail', 'notifyPractice', 'transcriptConsent']) {
      if (body[key] !== undefined) patch[key] = Boolean(body[key]);
    }

    if (Object.keys(fieldErrors).length) {
      return fail(res, 422, 'validation_failed', 'Please check the highlighted settings.', { fields: fieldErrors });
    }
    if (patch.displayName) repos.users.update(req.user.id, { displayName: patch.displayName });
    const profile = repos.profiles.update(req.user.id, patch);
    return res.json({ user: publicUser(repos.users.byId(req.user.id)), profile: publicProfile(profile) });
  });

  api.post('/onboarding', auth, (req, res) => {
    const body = req.body ?? {};
    const required = ['targetLanguage', 'level', 'goal', 'personality', 'explanationLanguage'];
    const missing = required.filter((key) => !body[key]);
    if (missing.length) return fail(res, 422, 'validation_failed', 'Finish every onboarding step before continuing.', { missing });

    const patch = {};
    const fieldErrors = {};
    for (const key of required) {
      const value = String(body[key]);
      const set = key === 'targetLanguage' ? VALID.language : VALID[key];
      if (!set.has(value)) fieldErrors[key] = 'Choose one of the available options.';
      else patch[key] = value;
    }
    if (body.correctionPreference) {
      if (!VALID.correctionPreference.has(String(body.correctionPreference))) fieldErrors.correctionPreference = 'Choose one of the available options.';
      else patch.correctionPreference = String(body.correctionPreference);
    }
    if (Object.keys(fieldErrors).length) return fail(res, 422, 'validation_failed', 'Please check your selections.', { fields: fieldErrors });

    patch.onboardedAt = new Date().toISOString();
    const profile = repos.profiles.update(req.user.id, patch);
    return res.json({
      user: publicUser(req.user),
      profile: publicProfile(profile),
      demoReady: hasScript(profile.targetLanguage),
      voice: publicProviderInfo(),
    });
  });

  api.delete('/account', auth, (req, res) => {
    repos.deleteUserData(req.user.id);
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  // --------------------------------------------------------------- voice
  api.get('/voice/config', auth, (req, res) => {
    res.json({
      voice: publicProviderInfo(),
      allowance: allowanceFor(repos, req.user.id),
      demoLanguage: hasScript(req.profile.targetLanguage),
      targetLanguage: req.profile.targetLanguage,
    });
  });

  api.post('/voice/session', auth, sessionLimiter, async (req, res) => {
    const profile = req.profile;
    if (!profile.onboardedAt) return fail(res, 409, 'onboarding_incomplete', 'Finish onboarding before starting a session.');

    const allowance = allowanceFor(repos, req.user.id);
    if (allowance.remainingSeconds <= 0) {
      return fail(res, 429, 'allowance_exhausted', `You have used today's ${Math.round(allowance.dailySeconds / 60)} minutes of free practice. Come back tomorrow or check your plan in Profile.`, { allowance });
    }

    const voice = publicProviderInfo();
    const scripted = hasScript(profile.targetLanguage);
    if (!voice.configured && !scripted) {
      const languageName = LANGUAGE_BY_CODE[profile.targetLanguage]?.name ?? profile.targetLanguage;
      return fail(
        res,
        409,
        'language_unsupported',
        `${languageName} needs a configured AI voice provider. This deployment has no provider configured, so only ${LANGUAGES.filter((l) => l.demo).map((l) => l.name).join(', ')} are available in demo mode.`,
        { voice },
      );
    }

    const conversation = repos.conversations.create({
      userId: req.user.id,
      targetLanguage: profile.targetLanguage,
      level: profile.level,
      goal: profile.goal,
      personality: profile.personality,
      mode: voice.configured ? 'live' : 'demo',
      provider: voice.provider,
      startedAt: new Date().toISOString(),
      limitSeconds: Math.min(MAX_SESSION_SECONDS, allowance.remainingSeconds),
      topicLabel: null,
    });

    let opening = null;
    let live = null;
    if (voice.configured) {
      const minted = await mintEphemeralToken({ profile, displayName: req.user.displayName, sessionMeta: { conversationId: conversation.id } });
      if (minted.ok) {
        live = {
          clientSecret: minted.clientSecret,
          expiresAt: minted.expiresAt,
          model: minted.model,
          baseUrl: minted.baseUrl,
          instructions: minted.instructions,
        };
        opening = { text: '', translation: '', topicLabel: 'Your companion will greet you', topicLabelEn: 'Your companion will greet you' };
      } else if (req.body?.fallback === false) {
        repos.conversations.end(conversation.id, req.user.id, { status: 'failed', durationSeconds: 0 });
        return fail(res, minted.status, minted.error, minted.message, { voice });
      } else {
        repos.conversations.end(conversation.id, req.user.id, { status: 'failed', durationSeconds: 0 });
        return fail(res, minted.status, minted.error, minted.message, { voice, canRetryInDemo: scripted });
      }
    }

    if (!live) {
      opening = buildOpening({
        language: profile.targetLanguage,
        level: profile.level,
        personality: profile.personality,
        goal: profile.goal,
        displayName: req.user.displayName,
        explanationLanguage: profile.explanationLanguage,
      });
      if (profile.transcriptConsent) {
        repos.messages.add({
          conversationId: conversation.id,
          userId: req.user.id,
          role: 'ai',
          text: opening.text,
          translation: opening.translation,
          meta: { topic: opening.topicLabel, demo: true },
        });
      }
      if (opening.topicLabel) repos.conversations.end(conversation.id, req.user.id, { status: 'active', topicLabel: opening.topicLabel });
    }

    return res.status(201).json({
      conversationId: conversation.id,
      mode: live ? 'live' : 'demo',
      provider: voice.provider,
      demoBadge: live ? null : 'Demo conversation — scripted replies, browser speech recognition and browser speech.',
      limitSeconds: Math.min(MAX_SESSION_SECONDS, allowance.remainingSeconds),
      allowance,
      opening,
      live,
      transcriptConsent: Boolean(profile.transcriptConsent),
    });
  });

  api.post('/voice/turn', auth, turnLimiter, (req, res) => {
    const conversationId = String(req.body?.conversationId ?? '');
    const conversation = repos.conversations.byId(conversationId, req.user.id);
    if (!conversation) return fail(res, 404, 'not_found', 'That conversation does not exist.');
    if (conversation.status !== 'active') return fail(res, 409, 'session_closed', 'That session has already ended.');
    if (conversation.mode !== 'demo') return fail(res, 409, 'wrong_mode', 'This session uses a live provider; send provider transcripts instead.');

    const text = String(req.body?.text ?? '').trim().slice(0, 1000);
    const intent = ['talk', 'slower', 'repeat', 'clarify'].includes(req.body?.intent) ? req.body.intent : 'talk';
    if (intent === 'talk' && text.length < 1) return fail(res, 422, 'validation_failed', 'No speech was recognised.');

    const profile = req.profile;
    const turnIndex = Number(conversation.turnCount || 0);
    const previous = repos.messages.list(conversation.id).filter((m) => m.role === 'ai');
    const lastAi = previous[previous.length - 1];

    const reply = buildReply({
      language: profile.targetLanguage,
      level: profile.level,
      goal: profile.goal,
      personality: profile.personality,
      turnIndex,
      userText: text,
      intent,
      lastAiText: lastAi?.text ?? '',
      lastAiTranslation: lastAi?.translation ?? '',
      explanationLanguage: profile.explanationLanguage,
    });

    let correction = null;
    if (intent === 'talk' && text && profile.correctionPreference !== 'afterwards') {
      correction = findCorrection({ language: profile.targetLanguage, text, explanationLanguage: profile.explanationLanguage });
      if (correction) {
        repos.corrections.add({
          userId: req.user.id,
          conversationId: conversation.id,
          language: profile.targetLanguage,
          said: correction.said,
          better: correction.better,
          reason: correction.reason,
          explanation: correction.explanation,
          example: correction.example,
          gloss: correction.gloss,
          preference: profile.correctionPreference,
        });
      }
    }

    if (profile.transcriptConsent) {
      if (text) {
        repos.messages.add({ conversationId: conversation.id, userId: req.user.id, role: 'user', text, meta: { intent } });
      }
      repos.messages.add({
        conversationId: conversation.id,
        userId: req.user.id,
        role: 'ai',
        text: reply.text,
        translation: reply.translation,
        meta: { topic: reply.topicLabel, demo: true },
      });
    }

    repos.conversations.end(conversation.id, req.user.id, {
      status: 'active',
      turnCount: turnIndex + 1,
      topicLabel: reply.topicLabel,
    });

    return res.json({
      reply: {
        text: reply.text,
        translation: reply.translation,
        slow: reply.slow,
        repeated: reply.repeated,
        topicLabel: reply.topicLabel,
        topicLabelEn: reply.topicLabelEn,
      },
      correction: correction && profile.correctionPreference !== 'afterwards' ? correction : null,
      deferredCorrections: profile.correctionPreference === 'afterwards',
      turnCount: turnIndex + 1,
    });
  });

  api.post('/voice/transcript', auth, turnLimiter, (req, res) => {
    const conversation = repos.conversations.byId(String(req.body?.conversationId ?? ''), req.user.id);
    if (!conversation) return fail(res, 404, 'not_found', 'That conversation does not exist.');
    if (conversation.mode !== 'live') return fail(res, 409, 'wrong_mode', 'This session runs in demo mode.');
    const role = req.body?.role === 'user' ? 'user' : 'ai';
    const text = String(req.body?.text ?? '').trim().slice(0, 2000);
    if (!text) return fail(res, 422, 'validation_failed', 'Nothing to save.');
    if (req.profile.transcriptConsent) {
      repos.messages.add({ conversationId: conversation.id, userId: req.user.id, role, text, meta: { provider: conversation.provider } });
    }
    repos.conversations.end(conversation.id, req.user.id, {
      status: 'active',
      turnCount: Number(conversation.turnCount || 0) + (role === 'user' ? 1 : 0),
    });
    return res.json({ ok: true });
  });

  api.post('/voice/correct', auth, (req, res) => {
    const conversation = repos.conversations.byId(String(req.body?.conversationId ?? ''), req.user.id);
    if (!conversation) return fail(res, 404, 'not_found', 'That conversation does not exist.');
    const said = String(req.body?.said ?? '').trim().slice(0, 1000);
    if (!said) return fail(res, 422, 'validation_failed', 'Nothing to check.');
    const correction = findCorrection({ language: req.profile.targetLanguage, text: said, explanationLanguage: req.profile.explanationLanguage });
    if (!correction) return res.json({ correction: null });
    const saved = repos.corrections.add({
      userId: req.user.id,
      conversationId: conversation.id,
      language: req.profile.targetLanguage,
      said: correction.said,
      better: correction.better,
      reason: correction.reason,
      explanation: correction.explanation,
      example: correction.example,
      gloss: correction.gloss,
      preference: req.profile.correctionPreference,
    });
    return res.json({ correction: saved });
  });

  api.post('/voice/end', auth, (req, res) => {
    const conversation = repos.conversations.byId(String(req.body?.conversationId ?? ''), req.user.id);
    if (!conversation) return fail(res, 404, 'not_found', 'That conversation does not exist.');

    const elapsed = Math.max(0, Math.round((Date.now() - new Date(conversation.startedAt).getTime()) / 1000));
    const durationSeconds = Math.min(elapsed, conversation.limitSeconds || MAX_SESSION_SECONDS);
    const ended = repos.conversations.end(conversation.id, req.user.id, {
      status: 'ended',
      durationSeconds,
      endedAt: new Date().toISOString(),
    });

    repos.users.update(req.user.id, {
      practiceSecondsUsed: Number(req.user.practiceSecondsUsed || 0) + durationSeconds,
    });

    const corrections = repos.corrections.forConversation(conversation.id);
    let closing = null;
    if (conversation.mode === 'demo') {
      closing = buildClosing({
        language: conversation.targetLanguage,
        level: conversation.level,
        turnCount: Number(conversation.turnCount || 0),
        displayName: req.user.displayName,
      });
    }

    if (!req.profile.transcriptConsent) repos.messages.removeForConversation(conversation.id);

    return res.json({
      session: {
        id: ended.id,
        durationSeconds,
        turnCount: Number(ended.turnCount || 0),
        topicLabel: ended.topicLabel,
        mode: ended.mode,
      },
      corrections,
      closing,
      allowance: allowanceFor(repos, req.user.id),
      savedTranscript: Boolean(req.profile.transcriptConsent),
    });
  });

  // ---------------------------------------------------------- vocabulary
  api.get('/vocabulary', auth, (req, res) => {
    const entries = repos.vocabulary.list(req.user.id, {
      q: String(req.query.q ?? ''),
      language: String(req.query.language ?? ''),
      status: String(req.query.status ?? ''),
    });
    res.json({ entries, languages: [...new Set(entries.map((e) => e.language))] });
  });

  api.post('/vocabulary', auth, (req, res) => {
    const term = String(req.body?.term ?? '').trim();
    if (term.length < 1 || term.length > 120) {
      return fail(res, 422, 'validation_failed', 'Enter a word or phrase (up to 120 characters).', { fields: { term: 'Enter a word or phrase.' } });
    }
    const language = String(req.body?.language ?? req.profile.targetLanguage);
    if (!VALID.language.has(language)) return fail(res, 422, 'validation_failed', 'Unknown language.');

    const result = repos.vocabulary.create(req.user.id, {
      term,
      meaning: req.body?.meaning,
      translation: req.body?.translation,
      example: req.body?.example,
      pronunciation: req.body?.pronunciation,
      language,
      source: ['manual', 'correction', 'session'].includes(req.body?.source) ? req.body.source : 'manual',
    });
    if (result.duplicate) return fail(res, 409, 'duplicate', 'That word is already in your library.', { entry: result.entry });
    return res.status(201).json({ entry: result.entry });
  });

  api.patch('/vocabulary/:id', auth, (req, res) => {
    const patch = {};
    if (req.body?.status !== undefined) {
      if (!['learning', 'familiar', 'review'].includes(String(req.body.status))) {
        return fail(res, 422, 'validation_failed', 'Unknown review status.');
      }
      patch.status = String(req.body.status);
    }
    for (const key of ['meaning', 'translation', 'example', 'pronunciation']) {
      if (req.body?.[key] !== undefined) patch[key] = String(req.body[key]).slice(0, 500);
    }
    const entry = repos.vocabulary.update(req.params.id, req.user.id, patch);
    if (!entry) return fail(res, 404, 'not_found', 'That vocabulary entry does not exist.');
    return res.json({ entry });
  });

  api.delete('/vocabulary/:id', auth, (req, res) => {
    const removed = repos.vocabulary.remove(req.params.id, req.user.id);
    if (!removed) return fail(res, 404, 'not_found', 'That vocabulary entry does not exist.');
    return res.json({ ok: true });
  });

  // ------------------------------------------------------------ progress
  api.get('/progress', auth, (req, res) => {
    const overview = repos.stats.overview(req.user.id);
    res.json({
      overview,
      allowance: allowanceFor(repos, req.user.id),
      corrections: repos.corrections.listForUser(req.user.id, 20),
      profile: publicProfile(req.profile),
    });
  });

  api.post('/corrections/:id/practise', auth, (req, res) => {
    const row = repos.corrections.markPractised(req.params.id, req.user.id);
    if (!row) return fail(res, 404, 'not_found', 'That correction does not exist.');
    return res.json({ correction: row });
  });

  api.get('/sessions/:id', auth, (req, res) => {
    const conversation = repos.conversations.byId(req.params.id, req.user.id);
    if (!conversation) return fail(res, 404, 'not_found', 'That session does not exist.');
    const messages = repos.messages.list(conversation.id);
    res.json({
      session: {
        id: conversation.id,
        targetLanguage: conversation.targetLanguage,
        level: conversation.level,
        topicLabel: conversation.topicLabel,
        mode: conversation.mode,
        startedAt: conversation.startedAt,
        endedAt: conversation.endedAt,
        durationSeconds: conversation.durationSeconds,
        turnCount: conversation.turnCount,
        status: conversation.status,
      },
      messages: messages.map((m) => ({ id: m.id, role: m.role, text: m.text, translation: m.translation, createdAt: m.createdAt })),
      corrections: repos.corrections.forConversation(conversation.id),
    });
  });

  return api;
}
