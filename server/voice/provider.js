import { buildCompanionInstructions } from '../demo/engine.js';

/**
 * Provider-independent voice layer.
 *
 * A provider is only "live" when AI_VOICE_PROVIDER and AI_VOICE_API_KEY are both
 * present. Until then the app runs the built-in demo engine and says so.
 */
const DEFAULTS = {
  openai: { baseUrl: 'https://api.openai.com', model: 'gpt-realtime' },
  elevenlabs: { baseUrl: 'https://api.elevenlabs.io', model: 'eleven_turbo_v2_5' },
};

export function getVoiceProvider() {
  const provider = (process.env.AI_VOICE_PROVIDER || '').trim().toLowerCase();
  const apiKey = (process.env.AI_VOICE_API_KEY || '').trim();
  const model = (process.env.AI_VOICE_MODEL || '').trim();
  const baseUrlRaw = (process.env.AI_VOICE_BASE_URL || '').trim();

  const missing = [];
  if (!provider) missing.push('AI_VOICE_PROVIDER');
  if (!apiKey) missing.push('AI_VOICE_API_KEY');
  if (!model) missing.push('AI_VOICE_MODEL');

  const known = Boolean(provider && DEFAULTS[provider]);
  const configured = Boolean(provider && apiKey);
  const baseUrl = (baseUrlRaw || DEFAULTS[provider]?.baseUrl || '').replace(/\/$/, '');

  return {
    provider: provider || 'demo',
    known,
    configured,
    mode: configured ? 'live' : 'demo',
    model: model || DEFAULTS[provider]?.model || '',
    baseUrl,
    missing,
    supportsEphemeralTokens: provider === 'openai',
  };
}

export function publicProviderInfo() {
  const info = getVoiceProvider();
  return {
    provider: info.provider,
    mode: info.mode,
    configured: info.configured,
    model: info.model || null,
    missing: info.missing,
    supportsEphemeralTokens: info.supportsEphemeralTokens,
    note: info.configured
      ? `Live voice via ${info.provider}.`
      : 'No AI voice provider is configured, so conversations use the built-in demo engine (scripted replies, browser speech recognition and browser speech synthesis).',
  };
}

/**
 * Mints a short-lived client credential so the permanent API key never reaches
 * the browser. Only the OpenAI Realtime shape is implemented; other providers
 * return a clear "unsupported" error instead of faking a connection.
 */
export async function mintEphemeralToken({ profile, displayName, sessionMeta }) {
  const info = getVoiceProvider();
  if (!info.configured) {
    return { ok: false, status: 503, error: 'provider_not_configured', message: 'No AI voice provider is configured. Add AI_VOICE_PROVIDER and AI_VOICE_API_KEY to enable live conversations.' };
  }
  if (!info.supportsEphemeralTokens) {
    return { ok: false, status: 501, error: 'provider_not_implemented', message: `Ephemeral session tokens are not implemented for "${info.provider}" in this build.` };
  }

  const instructions = buildCompanionInstructions({
    language: profile.targetLanguage,
    level: profile.level,
    goal: profile.goal,
    personality: profile.personality,
    explanationLanguage: profile.explanationLanguage,
    displayName,
  });

  try {
    const response = await fetch(`${info.baseUrl}/v1/realtime/client_secrets`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.AI_VOICE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        session: {
          type: 'realtime',
          model: info.model,
          instructions,
          audio: { output: { voice: 'alloy' } },
        },
      }),
      signal: AbortSignal.timeout(15_000),
    });

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = payload?.error?.message || `Provider rejected the session request (HTTP ${response.status}).`;
      const status = response.status === 429 ? 429 : 502;
      return { ok: false, status, error: 'provider_error', message, providerStatus: response.status };
    }

    const clientSecret = payload?.value || payload?.client_secret?.value;
    if (!clientSecret) {
      return { ok: false, status: 502, error: 'provider_error', message: 'Provider response did not include a client secret.' };
    }

    return {
      ok: true,
      clientSecret,
      expiresAt: payload?.expires_at ? new Date(payload.expires_at * 1000).toISOString() : null,
      model: info.model,
      baseUrl: info.baseUrl,
      instructions,
      sessionMeta,
    };
  } catch (err) {
    const timeout = err.name === 'TimeoutError' || err.name === 'AbortError';
    return {
      ok: false,
      status: timeout ? 504 : 502,
      error: 'provider_unreachable',
      message: timeout ? 'The voice provider did not respond in time.' : `Could not reach the voice provider: ${err.message}`,
    };
  }
}
