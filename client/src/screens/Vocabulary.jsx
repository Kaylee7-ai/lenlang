import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../AuthContext.jsx';
import { apiDelete, apiGet, apiPatch, apiPost, formatDate } from '../api.js';
import { LANGUAGE_BY_CODE, LANGUAGES } from '../../../shared/catalog.js';
import { Badge, EmptyState, Icon, Spinner } from '../components/ui.jsx';

const STATUS_LABELS = { learning: 'Learning', review: 'Needs review', familiar: 'Familiar' };

export default function Vocabulary() {
  const { profile } = useAuth();
  const [entries, setEntries] = useState(null);
  const [query, setQuery] = useState('');
  const [language, setLanguage] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [reviewIndex, setReviewIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [form, setForm] = useState({
    term: '',
    meaning: '',
    translation: '',
    example: '',
    pronunciation: '',
    language: profile?.targetLanguage ?? 'es',
  });

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (language) params.set('language', language);
    if (status) params.set('status', status);
    try {
      const data = await apiGet(`/vocabulary?${params.toString()}`);
      setEntries(data.entries);
      setError('');
    } catch (err) {
      setError(err.message);
      setEntries([]);
    }
  }, [query, language, status]);

  useEffect(() => {
    const timer = window.setTimeout(load, 180);
    return () => window.clearTimeout(timer);
  }, [load]);

  const languages = useMemo(() => {
    const set = new Set((entries ?? []).map((entry) => entry.language));
    set.add(profile?.targetLanguage);
    return [...set].filter(Boolean);
  }, [entries, profile]);

  const submit = async (event) => {
    event.preventDefault();
    if (!form.term.trim()) return;
    setBusy(true);
    setError('');
    try {
      await apiPost('/vocabulary', form);
      setForm({ term: '', meaning: '', translation: '', example: '', pronunciation: '', language: form.language });
      setShowForm(false);
      setNotice('Word saved to your library.');
      await load();
    } catch (err) {
      if (err.status === 409) setNotice('That word is already in your library.');
      else setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const toggleStatus = async (entry, nextStatus) => {
    setEntries((prev) => prev.map((item) => (item.id === entry.id ? { ...item, status: nextStatus } : item)));
    try {
      const data = await apiPatch(`/vocabulary/${entry.id}`, { status: nextStatus });
      setEntries((prev) => prev.map((item) => (item.id === entry.id ? data.entry : item)));
    } catch (err) {
      setError(err.message);
      await load();
    }
  };

  const remove = async (entry) => {
    setEntries((prev) => prev.filter((item) => item.id !== entry.id));
    try {
      await apiDelete(`/vocabulary/${entry.id}`);
      setNotice('Word removed.');
    } catch (err) {
      setError(err.message);
      await load();
    }
  };

  const reviewQueue = (entries ?? []).filter((entry) => entry.status !== 'familiar');
  const current = reviewQueue[reviewIndex];

  const nextReview = (markFamiliar) => {
    if (current && markFamiliar) toggleStatus(current, 'familiar');
    setRevealed(false);
    setReviewIndex((prev) => prev + 1);
  };

  return (
    <div className="screen">
      <header className="screen-head">
        <div>
          <p className="eyebrow">Your library</p>
          <h1>Vocabulary</h1>
        </div>
        <div className="head-badges">
          <Badge tone="cyan">{entries?.length ?? 0} saved</Badge>
          <button type="button" className="btn btn-primary" onClick={() => setShowForm((prev) => !prev)}>
            <Icon name={showForm ? 'x' : 'plus'} size={17} /> {showForm ? 'Close' : 'Add word'}
          </button>
        </div>
      </header>

      {error ? (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="alert alert-info" role="status">
          {notice}
          <button type="button" className="link-quiet" onClick={() => setNotice('')}>
            Dismiss
          </button>
        </div>
      ) : null}

      {showForm ? (
        <form className="card section" onSubmit={submit}>
          <h2>Save a word or phrase</h2>
          <div className="form-grid">
            <label className="field">
              <span className="field-label">Word or phrase *</span>
              <input
                className="input"
                value={form.term}
                onChange={(event) => setForm({ ...form, term: event.target.value })}
                required
                maxLength={120}
              />
            </label>
            <label className="field">
              <span className="field-label">Language</span>
              <select
                className="input"
                value={form.language}
                onChange={(event) => setForm({ ...form, language: event.target.value })}
              >
                {LANGUAGES.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span className="field-label">Meaning</span>
              <input
                className="input"
                value={form.meaning}
                onChange={(event) => setForm({ ...form, meaning: event.target.value })}
                maxLength={500}
              />
            </label>
            <label className="field">
              <span className="field-label">Translation</span>
              <input
                className="input"
                value={form.translation}
                onChange={(event) => setForm({ ...form, translation: event.target.value })}
                maxLength={500}
              />
            </label>
            <label className="field field-wide">
              <span className="field-label">Example sentence</span>
              <input
                className="input"
                value={form.example}
                onChange={(event) => setForm({ ...form, example: event.target.value })}
                maxLength={500}
              />
            </label>
            <label className="field field-wide">
              <span className="field-label">Pronunciation note (optional)</span>
              <input
                className="input"
                value={form.pronunciation}
                onChange={(event) => setForm({ ...form, pronunciation: event.target.value })}
                maxLength={500}
                placeholder="e.g. meh-GOO-stah"
              />
            </label>
          </div>
          <div className="row-actions">
            <button type="submit" className="btn btn-primary" disabled={busy || !form.term.trim()}>
              {busy ? <Spinner label="Saving" /> : <Icon name="check" size={17} />} Save word
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      <div className="toolbar card">
        <label className="search-field">
          <Icon name="search" size={17} />
          <span className="sr-only">Search vocabulary</span>
          <input
            className="input input-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search words, meanings, examples…"
            type="search"
          />
        </label>
        <div className="filter-row">
          <button type="button" className={`chip ${language === '' ? 'is-active' : ''}`} onClick={() => setLanguage('')}>
            All languages
          </button>
          {languages.map((code) => (
            <button
              key={code}
              type="button"
              className={`chip ${language === code ? 'is-active' : ''}`}
              onClick={() => setLanguage(code)}
            >
              {LANGUAGE_BY_CODE[code]?.name ?? code}
            </button>
          ))}
        </div>
        <div className="filter-row">
          {['', 'learning', 'review', 'familiar'].map((value) => (
            <button
              key={value || 'all'}
              type="button"
              className={`chip ${status === value ? 'is-active' : ''}`}
              onClick={() => setStatus(value)}
            >
              {value === '' ? 'Any status' : STATUS_LABELS[value]}
            </button>
          ))}
          <button
            type="button"
            className="chip chip-accent"
            onClick={() => {
              setReviewing((prev) => !prev);
              setReviewIndex(0);
              setRevealed(false);
            }}
            disabled={reviewQueue.length === 0}
          >
            <Icon name="repeat" size={15} /> {reviewing ? 'Stop review' : `Review ${reviewQueue.length}`}
          </button>
        </div>
      </div>

      {reviewing && current ? (
        <section className="card section review-card">
          <div className="section-head">
            <h2>Review session</h2>
            <span className="muted small">
              {reviewIndex + 1} of {reviewQueue.length}
            </span>
          </div>
          <p className="review-term">{current.term}</p>
          {current.pronunciation ? <p className="muted small">{current.pronunciation}</p> : null}
          {revealed ? (
            <div className="review-answer">
              {current.translation ? <p>{current.translation}</p> : null}
              {current.meaning ? <p className="muted">{current.meaning}</p> : null}
              {current.example ? <p className="correction-example">“{current.example}”</p> : null}
            </div>
          ) : (
            <button type="button" className="btn btn-ghost" onClick={() => setRevealed(true)}>
              Show meaning
            </button>
          )}
          <div className="row-actions">
            <button type="button" className="btn btn-primary" onClick={() => nextReview(true)}>
              <Icon name="check" size={16} /> I know this
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => nextReview(false)}>
              Keep reviewing
            </button>
          </div>
        </section>
      ) : null}

      {entries === null ? (
        <div className="card section">
          <Spinner label="Loading vocabulary" />
        </div>
      ) : entries.length === 0 ? (
        <EmptyState
          icon="book"
          title={query || language || status ? 'Nothing matches those filters' : 'No saved words yet'}
          body={
            query || language || status
              ? 'Try a different search or clear the filters.'
              : 'Save a word during a conversation or add one manually — everything you save is stored on your account.'
          }
          action={
            <button type="button" className="btn btn-primary" onClick={() => setShowForm(true)}>
              <Icon name="plus" size={17} /> Add your first word
            </button>
          }
        />
      ) : (
        <ul className="vocab-list">
          {entries.map((entry) => (
            <li key={entry.id} className="card vocab-item">
              <div className="vocab-main">
                <div className="vocab-top">
                  <strong>{entry.term}</strong>
                  <Badge tone={entry.status === 'familiar' ? 'cyan' : entry.status === 'review' ? 'warn' : 'violet'}>
                    {STATUS_LABELS[entry.status] ?? entry.status}
                  </Badge>
                  <span className="muted small">{LANGUAGE_BY_CODE[entry.language]?.name ?? entry.language}</span>
                </div>
                {entry.translation ? <p>{entry.translation}</p> : null}
                {entry.meaning ? <p className="muted small">{entry.meaning}</p> : null}
                {entry.example ? <p className="correction-example">“{entry.example}”</p> : null}
                <p className="fineprint">
                  {entry.pronunciation ? `${entry.pronunciation} · ` : ''}
                  Learned {formatDate(entry.createdAt)}
                </p>
              </div>
              <div className="vocab-actions">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => toggleStatus(entry, entry.status === 'familiar' ? 'learning' : 'familiar')}
                >
                  <Icon name="check" size={15} /> {entry.status === 'familiar' ? 'Mark learning' : 'Mark familiar'}
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => toggleStatus(entry, 'review')}>
                  <Icon name="repeat" size={15} /> Review
                </button>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(entry)} aria-label={`Remove ${entry.term}`}>
                  <Icon name="trash" size={15} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
