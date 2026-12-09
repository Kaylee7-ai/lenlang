import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiGet, apiPost, formatDate, formatDuration, relativeDay } from '../api.js';
import { Badge, EmptyState, Icon, Meter, Skeleton } from '../components/ui.jsx';

function dayLabel(date) {
  return new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short' });
}

export default function Progress() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [detail, setDetail] = useState(null);
  const [notice, setNotice] = useState('');

  const load = () =>
    apiGet('/progress')
      .then((result) => setData(result))
      .catch((err) => setError(err.message));

  useEffect(() => {
    load();
  }, []);

  const overview = data?.overview;
  const weeklyMax = Math.max(60, ...(overview?.weekly ?? []).map((day) => day.seconds));

  const practise = async (correction) => {
    try {
      await apiPost(`/corrections/${correction.id}/practise`, {});
      setNotice('Marked as practised.');
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const openSession = async (id) => {
    try {
      const result = await apiGet(`/sessions/${id}`);
      setDetail(result);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="screen">
      <header className="screen-head">
        <div>
          <p className="eyebrow">Where you are</p>
          <h1>Progress</h1>
        </div>
        {overview ? <Badge tone="cyan">{formatDuration(overview.totalSeconds)} spoken</Badge> : null}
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

      {!overview ? (
        <div className="card section">
          <Skeleton lines={4} />
        </div>
      ) : overview.sessionCount === 0 ? (
        <EmptyState
          icon="chart"
          title="Your progress starts with one conversation"
          body="Statistics here are calculated from saved sessions only — nothing is invented. Finish a practice session and this page fills in."
          action={
            <Link className="btn btn-primary" to="/app/practise">
              <Icon name="mic" size={17} /> Start a conversation
            </Link>
          }
        />
      ) : (
        <>
          <div className="stat-grid">
            <article className="card stat">
              <span className="stat-icon" aria-hidden="true">
                <Icon name="clock" size={18} />
              </span>
              <strong className="stat-value">{formatDuration(overview.totalSeconds)}</strong>
              <span className="stat-label">Total speaking time</span>
            </article>
            <article className="card stat">
              <span className="stat-icon" aria-hidden="true">
                <Icon name="mic" size={18} />
              </span>
              <strong className="stat-value">{overview.sessionCount}</strong>
              <span className="stat-label">Sessions</span>
            </article>
            <article className="card stat">
              <span className="stat-icon" aria-hidden="true">
                <Icon name="book" size={18} />
              </span>
              <strong className="stat-value">{overview.vocabularyCount}</strong>
              <span className="stat-label">Words saved</span>
              <span className="stat-hint">{overview.familiarCount} familiar</span>
            </article>
            <article className="card stat">
              <span className="stat-icon" aria-hidden="true">
                <Icon name="spark" size={18} />
              </span>
              <strong className="stat-value">{overview.correctionCount}</strong>
              <span className="stat-label">Corrections</span>
              <span className="stat-hint">{overview.correctionsPractised} practised</span>
            </article>
          </div>

          <section className="card section">
            <div className="section-head">
              <h2>Last seven days</h2>
              <span className="muted small">{Math.round(overview.weekSeconds / 60)} min this week</span>
            </div>
            <div className="bars" role="img" aria-label="Speaking time for each of the last seven days">
              {overview.weekly.map((day) => (
                <div key={day.date} className="bar-col">
                  <span className="bar-value">{day.seconds > 0 ? `${Math.round(day.seconds / 60)}m` : ''}</span>
                  <span className="bar-track">
                    <span
                      className="bar-fill"
                      style={{ height: `${Math.max(day.seconds > 0 ? 6 : 2, Math.round((day.seconds / weeklyMax) * 100))}%` }}
                    />
                  </span>
                  <span className="bar-label">{dayLabel(day.date)}</span>
                </div>
              ))}
            </div>
          </section>

          <div className="two-col">
            <section className="card section">
              <div className="section-head">
                <h2>Topics practised</h2>
              </div>
              {overview.topics.length === 0 ? (
                <p className="muted small">Topics appear once sessions are saved.</p>
              ) : (
                <ul className="topic-stats">
                  {overview.topics.map((topic) => (
                    <li key={topic.label}>
                      <div className="topic-stat-head">
                        <span>{topic.label}</span>
                        <strong>{topic.count}</strong>
                      </div>
                      <Meter value={topic.count} max={overview.topics[0].count} label={`${topic.label} sessions`} />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="card section">
              <div className="section-head">
                <h2>Recurring mistakes</h2>
              </div>
              {overview.recurringMistakes.length === 0 ? (
                <p className="muted small">
                  Not enough correction data yet. Patterns appear once the same kind of slip shows up more than once.
                </p>
              ) : (
                <ul className="mistake-list">
                  {overview.recurringMistakes.map((mistake) => (
                    <li key={mistake.reason}>
                      <div className="mistake-head">
                        <Badge tone="warn">{mistake.count}×</Badge>
                        <span>{mistake.reason}</span>
                      </div>
                      {mistake.example ? (
                        <p className="muted small">
                          “{mistake.example}” → “{mistake.better}”
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <section className="card section">
            <div className="section-head">
              <h2>Recent sessions</h2>
              <Link className="link-quiet" to="/app/practise">
                Practise again
              </Link>
            </div>
            {overview.recentSessions.length === 0 ? (
              <p className="muted small">No saved sessions yet.</p>
            ) : (
              <ul className="session-list">
                {overview.recentSessions.map((session) => (
                  <li key={session.id}>
                    <button type="button" className="session-row" onClick={() => openSession(session.id)}>
                      <span className="session-icon" aria-hidden="true">
                        <Icon name="wave" size={18} />
                      </span>
                      <span className="session-main">
                        <strong>{session.topicLabel || 'Practice conversation'}</strong>
                        <small>
                          {relativeDay(session.startedAt)} · {formatDuration(session.durationSeconds)} · {session.turnCount} turns ·{' '}
                          {session.mode === 'demo' ? 'demo' : 'live'}
                        </small>
                      </span>
                      <Icon name="chevron" size={18} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card section">
            <div className="section-head">
              <h2>Corrections</h2>
              <span className="muted small">{data.corrections.length} stored</span>
            </div>
            {data.corrections.length === 0 ? (
              <p className="muted small">Corrections collected during conversations will be listed here.</p>
            ) : (
              <ul className="correction-list">
                {data.corrections.map((correction) => (
                  <li key={correction.id} className="correction">
                    <p className="correction-said">
                      You said: <em>{correction.said}</em>
                    </p>
                    <p className="correction-better">
                      More natural: <strong>{correction.better}</strong>
                    </p>
                    <p className="small">{correction.explanation}</p>
                    <p className="correction-example">“{correction.example}”</p>
                    <div className="row-actions">
                      <span className="muted small">{formatDate(correction.createdAt)}</span>
                      {correction.practisedAt ? (
                        <Badge tone="cyan">Practised</Badge>
                      ) : (
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => practise(correction)}>
                          <Icon name="repeat" size={15} /> Mark practised
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      {detail ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Session details">
          <div className="card modal">
            <div className="section-head">
              <h2>{detail.session.topicLabel || 'Session'}</h2>
              <button type="button" className="icon-btn" onClick={() => setDetail(null)} aria-label="Close details">
                <Icon name="x" size={18} />
              </button>
            </div>
            <p className="muted small">
              {relativeDay(detail.session.startedAt)} · {formatDuration(detail.session.durationSeconds)} ·{' '}
              {detail.session.turnCount} turns · {detail.session.mode === 'demo' ? 'demo engine' : detail.session.provider}
            </p>
            {detail.transcript?.length ? (
              <ul className="detail-transcript">
                {detail.transcript.map((line, index) => (
                  <li key={index} className={`bubble ${line.role === 'ai' ? 'ai' : 'user'}`}>
                    <span className="bubble-role">{line.role === 'ai' ? 'Companion' : 'You'}</span>
                    <p>{line.text}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted small">No transcript was stored for this session.</p>
            )}
            <div className="row-actions">
              <Link className="btn btn-primary" to="/app/practise" onClick={() => setDetail(null)}>
                Practise again
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
