import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import { apiPost, formatDate } from '../api.js';
import {
  CORRECTION_PREFERENCES,
  EXPLANATION_LANGUAGES,
  GOALS,
  LANGUAGE_BY_CODE,
  LANGUAGES,
  LEVELS,
  PERSONALITIES,
} from '../../../shared/catalog.js';
import { Badge, Icon, Spinner } from '../components/ui.jsx';

export default function Profile() {
  const { user, profile, allowance, voice, saveProfile, signOut, deleteAccount, refreshSession } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [password, setPassword] = useState({ currentPassword: '', password: '' });
  const [passwordState, setPasswordState] = useState({ busy: false, error: '', ok: '' });

  useEffect(() => {
    if (profile && !form) {
      setForm({
        displayName: user?.displayName ?? '',
        explanationLanguage: profile.explanationLanguage,
        targetLanguage: profile.targetLanguage,
        level: profile.level,
        goal: profile.goal,
        personality: profile.personality,
        correctionPreference: profile.correctionPreference,
        dailyGoalMinutes: profile.dailyGoalMinutes,
        notifyEmail: profile.notifyEmail,
        notifyPractice: profile.notifyPractice,
        transcriptConsent: profile.transcriptConsent,
      });
    }
  }, [profile, user, form]);

  const dirty = useMemo(() => {
    if (!form || !profile) return false;
    return Object.keys(form).some((key) => form[key] !== profile[key]);
  }, [form, profile]);

  if (!form) {
    return (
      <div className="screen">
        <div className="card section">
          <Spinner label="Loading your settings" />
        </div>
      </div>
    );
  }

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await saveProfile(form);
      setNotice('Settings saved.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (event) => {
    event.preventDefault();
    setPasswordState({ busy: true, error: '', ok: '' });
    try {
      await apiPost('/auth/password', password);
      setPassword({ currentPassword: '', password: '' });
      setPasswordState({ busy: false, error: '', ok: 'Password updated.' });
    } catch (err) {
      setPasswordState({ busy: false, error: err.message, ok: '' });
    }
  };

  const removeAccount = async () => {
    if (confirmDelete !== 'DELETE') {
      setError('Type DELETE to confirm account removal.');
      return;
    }
    setDeleting(true);
    try {
      await deleteAccount();
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message);
      setDeleting(false);
    }
  };

  const usedMinutes = Math.round(((allowance?.usedSeconds ?? 0) || 0) / 60);
  const limitMinutes = Math.round(((allowance?.limitSeconds ?? 0) || 0) / 60);

  return (
    <div className="screen">
      <header className="screen-head">
        <div>
          <p className="eyebrow">Your account</p>
          <h1>Profile &amp; settings</h1>
        </div>
        <Badge tone={voice?.configured ? 'cyan' : 'warn'}>{voice?.configured ? 'Live voice configured' : 'Demo voice mode'}</Badge>
      </header>

      {error ? (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="alert alert-info" role="status">
          {notice}
        </div>
      ) : null}

      <form className="card section" onSubmit={submit}>
        <div className="section-head">
          <h2>Learning preferences</h2>
          <span className="muted small">{dirty ? 'Unsaved changes' : 'All changes saved'}</span>
        </div>

        <div className="form-grid">
          <label className="field">
            <span className="field-label">Display name</span>
            <input
              className="input"
              value={form.displayName}
              onChange={(event) => set('displayName', event.target.value)}
              maxLength={40}
              required
            />
          </label>
          <label className="field">
            <span className="field-label">Account email</span>
            <input className="input" value={user?.email ?? ''} readOnly disabled />
          </label>

          <label className="field">
            <span className="field-label">Explanation language</span>
            <select className="input" value={form.explanationLanguage} onChange={(event) => set('explanationLanguage', event.target.value)}>
              {EXPLANATION_LANGUAGES.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field-label">Learning language</span>
            <select className="input" value={form.targetLanguage} onChange={(event) => set('targetLanguage', event.target.value)}>
              {LANGUAGES.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span className="field-label">Proficiency level</span>
            <select className="input" value={form.level} onChange={(event) => set('level', event.target.value)}>
              {LEVELS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field-label">Learning goal</span>
            <select className="input" value={form.goal} onChange={(event) => set('goal', event.target.value)}>
              {GOALS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span className="field-label">Companion personality</span>
            <select className="input" value={form.personality} onChange={(event) => set('personality', event.target.value)}>
              {PERSONALITIES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field-label">Daily speaking goal</span>
            <select
              className="input"
              value={form.dailyGoalMinutes}
              onChange={(event) => set('dailyGoalMinutes', Number(event.target.value))}
            >
              {[5, 10, 15, 20, 30, 45, 60].map((minutes) => (
                <option key={minutes} value={minutes}>
                  {minutes} minutes
                </option>
              ))}
            </select>
          </label>
        </div>

        <fieldset className="fieldset">
          <legend>Correction style</legend>
          <div className="option-stack">
            {CORRECTION_PREFERENCES.map((item) => (
              <label key={item.id} className={`option-row ${form.correctionPreference === item.id ? 'is-selected' : ''}`}>
                <input
                  type="radio"
                  name="correctionPreference"
                  value={item.id}
                  checked={form.correctionPreference === item.id}
                  onChange={() => set('correctionPreference', item.id)}
                />
                <span>
                  <strong>{item.name}</strong>
                  <small>{item.description}</small>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="fieldset">
          <legend>Notifications &amp; privacy</legend>
          <label className="toggle-row">
            <input type="checkbox" checked={Boolean(form.notifyPractice)} onChange={(event) => set('notifyPractice', event.target.checked)} />
            <span>
              <strong>Practice reminders</strong>
              <small>In-app reminders when you have not practised today.</small>
            </span>
          </label>
          <label className="toggle-row">
            <input type="checkbox" checked={Boolean(form.notifyEmail)} onChange={(event) => set('notifyEmail', event.target.checked)} />
            <span>
              <strong>Product emails</strong>
              <small>Occasional product updates. No marketing lists are shared with third parties.</small>
            </span>
          </label>
          <label className="toggle-row">
            <input
              type="checkbox"
              checked={Boolean(form.transcriptConsent)}
              onChange={(event) => set('transcriptConsent', event.target.checked)}
            />
            <span>
              <strong>Store conversation transcripts</strong>
              <small>
                When off, sessions still record duration and statistics but no transcript text is saved. You can delete your account at
                any time.
              </small>
            </span>
          </label>
        </fieldset>

        <div className="row-actions">
          <button type="submit" className="btn btn-primary" disabled={saving || !dirty}>
            {saving ? <Spinner label="Saving" /> : <Icon name="check" size={17} />} Save settings
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setForm(null);
              setNotice('');
              setError('');
            }}
            disabled={!dirty}
          >
            Reset
          </button>
        </div>
      </form>

      <section className="card section">
        <div className="section-head">
          <h2>Practice allowance</h2>
          <Badge tone="cyan">
            {usedMinutes} / {limitMinutes} min today
          </Badge>
        </div>
        <p className="muted small">
          Speaking time is metered server-side per account. Session length is capped at{' '}
          {Math.round((allowance?.maxSessionSeconds ?? 600) / 60)} minutes so a single conversation cannot exhaust the allowance.
        </p>
        <ul className="plain-list">
          <li>
            <Icon name="globe" size={16} /> Voice mode: {voice?.configured ? `${voice.provider} (live)` : 'demo engine (no provider configured)'}
          </li>
          <li>
            <Icon name="shield" size={16} /> Credentials stay on the server; the browser never receives a provider API key.
          </li>
          <li>
            <Icon name="clock" size={16} /> Allowance resets daily at midnight UTC.
          </li>
        </ul>
        <div className="row-actions">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => refreshSession()}>
            Refresh usage
          </button>
        </div>
      </section>

      <section className="card section">
        <div className="section-head">
          <h2>Password</h2>
        </div>
        <form className="form-grid" onSubmit={changePassword}>
          <label className="field">
            <span className="field-label">Current password</span>
            <input
              className="input"
              type="password"
              autoComplete="current-password"
              value={password.currentPassword}
              onChange={(event) => setPassword({ ...password, currentPassword: event.target.value })}
              required
            />
          </label>
          <label className="field">
            <span className="field-label">New password</span>
            <input
              className="input"
              type="password"
              autoComplete="new-password"
              value={password.password}
              onChange={(event) => setPassword({ ...password, password: event.target.value })}
              minLength={10}
              required
            />
          </label>
          <div className="field field-wide">
            {passwordState.error ? (
              <p className="field-error" role="alert">
                {passwordState.error}
              </p>
            ) : null}
            {passwordState.ok ? <p className="field-ok">{passwordState.ok}</p> : null}
            <button type="submit" className="btn btn-ghost" disabled={passwordState.busy}>
              {passwordState.busy ? <Spinner label="Updating" /> : <Icon name="lock" size={16} />} Update password
            </button>
          </div>
        </form>
      </section>

      <section className="card section">
        <div className="section-head">
          <h2>Session</h2>
          <span className="muted small">Member since {formatDate(user?.createdAt)}</span>
        </div>
        <p className="muted small">
          Signed in as {user?.email}. Learning {LANGUAGE_BY_CODE[profile.targetLanguage]?.name ?? profile.targetLanguage}.
        </p>
        <div className="row-actions">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={async () => {
              await signOut();
              navigate('/', { replace: true });
            }}
          >
            <Icon name="logout" size={17} /> Sign out
          </button>
        </div>
      </section>

      <section className="card section danger-zone">
        <div className="section-head">
          <h2>Delete account</h2>
        </div>
        <p className="muted small">
          This permanently deletes your profile, sessions, transcripts, vocabulary and corrections. It cannot be undone.
        </p>
        <div className="delete-row">
          <label className="field">
            <span className="field-label">Type DELETE to confirm</span>
            <input className="input" value={confirmDelete} onChange={(event) => setConfirmDelete(event.target.value)} />
          </label>
          <button type="button" className="btn btn-danger" onClick={removeAccount} disabled={deleting || confirmDelete !== 'DELETE'}>
            {deleting ? <Spinner label="Deleting" /> : <Icon name="trash" size={16} />} Delete my account
          </button>
        </div>
      </section>
    </div>
  );
}
