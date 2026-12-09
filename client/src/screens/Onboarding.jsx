import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import { apiGet } from '../api.js';
import { Orb } from '../components/Orb.jsx';
import { Badge, Icon, Spinner } from '../components/ui.jsx';

const STEPS = ['Languages', 'Level & goal', 'Companion'];

export default function Onboarding() {
  const { user, profile, saveProfile, finishOnboarding, voice } = useAuth();
  const navigate = useNavigate();
  const [catalog, setCatalog] = useState(null);
  const [step, setStep] = useState(0);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const draftKey = `lenlang.onboarding.${user?.id ?? 'anon'}`;

  const [form, setForm] = useState(() => {
    const base = {
      explanationLanguage: profile?.explanationLanguage ?? 'en',
      targetLanguage: profile?.targetLanguage ?? 'es',
      level: profile?.level ?? 'beginner',
      goal: profile?.goal ?? 'everyday',
      personality: profile?.personality ?? 'friendly',
      correctionPreference: profile?.correctionPreference ?? 'gentle',
    };
    try {
      const saved = JSON.parse(localStorage.getItem(`lenlang.onboarding.${user?.id ?? 'anon'}`) || 'null');
      return saved ? { ...base, ...saved } : base;
    } catch {
      return base;
    }
  });

  useEffect(() => {
    let alive = true;
    apiGet('/catalog')
      .then((data) => {
        if (alive) setCatalog(data);
      })
      .catch((err) => alive && setError(err.message));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(draftKey, JSON.stringify(form));
    } catch {
      /* storage may be unavailable; the server copy is still authoritative */
    }
  }, [draftKey, form]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const filteredLanguages = useMemo(() => {
    if (!catalog) return [];
    const query = search.trim().toLowerCase();
    if (!query) return catalog.languages;
    return catalog.languages.filter(
      (language) =>
        language.name.toLowerCase().includes(query) ||
        language.nativeName.toLowerCase().includes(query) ||
        language.code.includes(query),
    );
  }, [catalog, search]);

  const selectedLanguage = catalog?.languages.find((language) => language.code === form.targetLanguage);
  const providerConfigured = Boolean(catalog?.voice?.configured ?? voice?.configured);
  const languageNeedsProvider = selectedLanguage ? !selectedLanguage.demo && !providerConfigured : false;

  const persistStep = async (nextStep) => {
    setError('');
    setBusy(true);
    try {
      await saveProfile({
        explanationLanguage: form.explanationLanguage,
        targetLanguage: form.targetLanguage,
        level: form.level,
        goal: form.goal,
        personality: form.personality,
        correctionPreference: form.correctionPreference,
      });
      setStep(nextStep);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const finish = async () => {
    setError('');
    setBusy(true);
    try {
      await finishOnboarding(form);
      try {
        localStorage.removeItem(draftKey);
      } catch {
        /* ignore */
      }
      navigate('/app', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (!catalog) {
    return (
      <div className="fullpage">
        <Orb state="connecting" size="md" />
        <p className="muted">Loading languages…</p>
      </div>
    );
  }

  return (
    <div className="onboarding">
      <header className="onboarding-head">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <span />
          </span>
          <span className="brand-text">
            Lenlang
            <small>internal name</small>
          </span>
        </div>
        <div className="steps" role="list" aria-label="Setup progress">
          {STEPS.map((label, index) => (
            <div
              key={label}
              role="listitem"
              className={`step ${index === step ? 'is-current' : ''} ${index < step ? 'is-done' : ''}`}
            >
              <span className="step-dot">{index < step ? <Icon name="check" size={13} /> : index + 1}</span>
              <span className="step-label">{label}</span>
            </div>
          ))}
        </div>
      </header>

      <div className="onboarding-body">
        {error ? (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        ) : null}

        {step === 0 ? (
          <section className="card panel">
            <h1>What should we speak?</h1>
            <p className="muted">
              Pick the language you want to practise and the language your companion should use when it
              explains something tricky.
            </p>

            <div className="two-col">
              <label className="field">
                <span className="field-label">I want to learn</span>
                <span className="input-wrap">
                  <span className="input-icon" aria-hidden="true">
                    <Icon name="search" size={16} />
                  </span>
                  <input
                    className="input input-with-icon"
                    placeholder="Search languages"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    aria-label="Search languages"
                  />
                </span>
              </label>
              <label className="field">
                <span className="field-label">Explain things in</span>
                <select
                  className="input select"
                  value={form.explanationLanguage}
                  onChange={(event) => set('explanationLanguage', event.target.value)}
                >
                  {catalog.explanationLanguages.map((language) => (
                    <option key={language.code} value={language.code}>
                      {language.name} ({language.nativeName})
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="language-grid" role="radiogroup" aria-label="Target language">
              {filteredLanguages.map((language) => {
                const selected = form.targetLanguage === language.code;
                const needsProvider = !language.demo && !providerConfigured;
                return (
                  <button
                    key={language.code}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    className={`language-card ${selected ? 'is-selected' : ''}`}
                    onClick={() => set('targetLanguage', language.code)}
                  >
                    <span className="language-emoji" aria-hidden="true">
                      {language.emoji}
                    </span>
                    <span className="language-text">
                      <strong>{language.name}</strong>
                      <small>{language.nativeName}</small>
                    </span>
                    {needsProvider ? (
                      <span className="language-flag" title="Requires a configured voice provider">
                        provider needed
                      </span>
                    ) : (
                      <span className="language-flag ok">demo ready</span>
                    )}
                  </button>
                );
              })}
              {filteredLanguages.length === 0 ? <p className="muted">No languages match “{search}”.</p> : null}
            </div>

            {languageNeedsProvider ? (
              <div className="alert alert-warn" role="status">
                {selectedLanguage.name} has no built-in demo script and no voice provider is configured on
                this server yet. You can finish setup, but conversations in {selectedLanguage.name} will
                stay unavailable until <code>AI_VOICE_PROVIDER</code> and <code>AI_VOICE_API_KEY</code> are
                set.
              </div>
            ) : null}

            <div className="panel-actions">
              <span className="muted small">Saved to your profile as you go.</span>
              <button type="button" className="btn btn-primary" onClick={() => persistStep(1)} disabled={busy}>
                {busy ? <Spinner label="Saving" /> : 'Continue'}
                <Icon name="arrow" size={18} />
              </button>
            </div>
          </section>
        ) : null}

        {step === 1 ? (
          <section className="card panel">
            <h1>Where are you now?</h1>
            <p className="muted">Your companion adjusts vocabulary and pace to this level.</p>

            <div className="level-list" role="radiogroup" aria-label="Proficiency level">
              {catalog.levels.map((level) => (
                <button
                  key={level.id}
                  type="button"
                  role="radio"
                  aria-checked={form.level === level.id}
                  className={`level-card ${form.level === level.id ? 'is-selected' : ''}`}
                  onClick={() => set('level', level.id)}
                >
                  <strong>{level.name}</strong>
                  <small>{level.description}</small>
                </button>
              ))}
            </div>

            <h2 className="subhead">What are you practising for?</h2>
            <div className="chip-row" role="radiogroup" aria-label="Learning goal">
              {catalog.goals.map((goal) => (
                <button
                  key={goal.id}
                  type="button"
                  role="radio"
                  aria-checked={form.goal === goal.id}
                  className={`chip ${form.goal === goal.id ? 'is-selected' : ''}`}
                  onClick={() => set('goal', goal.id)}
                >
                  {goal.name}
                </button>
              ))}
            </div>

            <div className="panel-actions">
              <button type="button" className="btn btn-quiet" onClick={() => setStep(0)}>
                Back
              </button>
              <button type="button" className="btn btn-primary" onClick={() => persistStep(2)} disabled={busy}>
                {busy ? <Spinner label="Saving" /> : 'Continue'}
                <Icon name="arrow" size={18} />
              </button>
            </div>
          </section>
        ) : null}

        {step === 2 ? (
          <section className="card panel">
            <h1>Meet your companion</h1>
            <p className="muted">
              These are four styles of the same conversation system — not four different assistants.
            </p>

            <div className="personality-grid" role="radiogroup" aria-label="Companion personality">
              {catalog.personalities.map((personality) => (
                <button
                  key={personality.id}
                  type="button"
                  role="radio"
                  aria-checked={form.personality === personality.id}
                  className={`personality-card ${form.personality === personality.id ? 'is-selected' : ''}`}
                  onClick={() => set('personality', personality.id)}
                >
                  <span className="personality-name">{personality.name}</span>
                  <span className="personality-desc">{personality.description}</span>
                  <span className="personality-example">“{personality.example}”</span>
                </button>
              ))}
            </div>

            <h2 className="subhead">How do you like corrections?</h2>
            <div className="correction-options" role="radiogroup" aria-label="Correction preference">
              {catalog.correctionPreferences.map((preference) => (
                <button
                  key={preference.id}
                  type="button"
                  role="radio"
                  aria-checked={form.correctionPreference === preference.id}
                  className={`correction-card ${form.correctionPreference === preference.id ? 'is-selected' : ''}`}
                  onClick={() => set('correctionPreference', preference.id)}
                >
                  <strong>{preference.name}</strong>
                  <small>{preference.description}</small>
                </button>
              ))}
            </div>

            <div className="summary-strip">
              <Badge tone="cyan">{selectedLanguage?.emoji} {selectedLanguage?.name}</Badge>
              <Badge>{catalog.levels.find((level) => level.id === form.level)?.name}</Badge>
              <Badge>{catalog.goals.find((goal) => goal.id === form.goal)?.name}</Badge>
              <Badge>{catalog.personalities.find((item) => item.id === form.personality)?.name}</Badge>
            </div>

            <div className="panel-actions">
              <button type="button" className="btn btn-quiet" onClick={() => setStep(1)}>
                Back
              </button>
              <button type="button" className="btn btn-primary btn-lg" onClick={finish} disabled={busy}>
                {busy ? (
                  <>
                    <Spinner label="Saving setup" /> Finishing…
                  </>
                ) : (
                  <>
                    Start practising
                    <Icon name="arrow" size={18} />
                  </>
                )}
              </button>
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
