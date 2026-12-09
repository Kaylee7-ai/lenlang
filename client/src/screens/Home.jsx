import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import { apiGet, formatDuration, relativeDay } from '../api.js';
import { Badge, EmptyState, Icon, Meter, Skeleton } from '../components/ui.jsx';

const SUGGESTIONS = [
  'Ordering food you have never tried',
  'The best trip you almost missed',
  'A film you would defend forever',
  'Your dream job interview',
  'Small talk with a new neighbour',
  'Explaining your hometown',
];

export default function Home() {
  const { user, profile, allowance, voice } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    apiGet('/progress')
      .then((result) => alive && setData(result))
      .catch((err) => alive && setError(err.message));
    return () => {
      alive = false;
    };
  }, []);

  const overview = data?.overview;
  const liveAllowance = data?.allowance ?? allowance;
  const goalSeconds = (profile?.dailyGoalMinutes ?? 10) * 60;
  const todaySeconds = overview?.todaySeconds ?? 0;
  const isDemo = !(voice?.configured ?? false);

  const suggestions = useMemo(() => {
    const recent = new Set((overview?.recentSessions ?? []).map((session) => session.topicLabel));
    return SUGGESTIONS.filter((topic) => !recent.has(topic)).slice(0, 3);
  }, [overview]);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="screen">
      <header className="screen-head">
        <div>
          <p className="eyebrow">{greeting}</p>
          <h1>{user?.displayName ?? 'Learner'}</h1>
        </div>
        <div className="head-badges">
          <Badge tone="cyan">{profile?.targetLanguageName ?? profile?.targetLanguage}</Badge>
          <Badge>{profile?.levelName ?? profile?.level}</Badge>
        </div>
      </header>

      {error ? (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      ) : null}

      <section className="live-card card">
        <div className="live-card-glow" aria-hidden="true" />
        <div className="live-card-body">
          <div className="live-card-copy">
            <Badge tone={isDemo ? 'warn' : 'cyan'}>
              {isDemo ? 'Demo conversation engine' : `Live · ${voice?.provider}`}
            </Badge>
            <h2>Start a live conversation</h2>
            <p>
              {isDemo
                ? 'Scripted practice turns with real browser speech recognition and speech output. Every reply is labelled as demo.'
                : 'Talk to your companion in real time. It listens, replies out loud and hands the turn back to you.'}
            </p>
            <div className="live-card-meta">
              <span>
                <Icon name="clock" size={15} /> {Math.round((liveAllowance?.remainingSeconds ?? 0) / 60)} min left
                today
              </span>
              <span>
                <Icon name="spark" size={15} /> {profile?.personalityName ?? 'Friendly companion'}
              </span>
            </div>
            <Link className="btn btn-primary btn-lg" to="/app/practise">
              <Icon name="mic" size={18} /> Start a live conversation
            </Link>
          </div>
          <div className="live-card-side">
            <div className="mini-orb" aria-hidden="true">
              <span className="mini-orb-core" />
              <span className="mini-orb-ring" />
              <span className="mini-orb-ring delay" />
            </div>
            <p className="muted small">Hands-free after you press start</p>
          </div>
        </div>
      </section>

      <div className="stat-grid">
        <article className="card stat">
          <span className="stat-label">Daily goal</span>
          {overview ? (
            <>
              <strong className="stat-value">
                {Math.floor(todaySeconds / 60)}
                <small> / {profile?.dailyGoalMinutes ?? 10} min</small>
              </strong>
              <Meter value={todaySeconds} max={goalSeconds} label="Daily speaking goal progress" />
            </>
          ) : (
            <Skeleton lines={2} />
          )}
        </article>
        <article className="card stat">
          <span className="stat-label">This week</span>
          {overview ? (
            <strong className="stat-value">
              {Math.round(overview.weekSeconds / 60)}
              <small> min</small>
            </strong>
          ) : (
            <Skeleton lines={2} />
          )}
          <span className="muted small">
            {overview?.weekly?.filter((day) => day.seconds > 0).length ?? 0} active days
          </span>
        </article>
        <article className="card stat">
          <span className="stat-label">Vocabulary</span>
          {overview ? (
            <strong className="stat-value">
              {overview.vocabularyCount}
              <small> words</small>
            </strong>
          ) : (
            <Skeleton lines={2} />
          )}
          <span className="muted small">{overview?.familiarCount ?? 0} marked familiar</span>
        </article>
        <article className="card stat">
          <span className="stat-label">Sessions</span>
          {overview ? (
            <strong className="stat-value">{overview.sessionCount}</strong>
          ) : (
            <Skeleton lines={2} />
          )}
          <span className="muted small">{formatDuration(overview?.totalSeconds ?? 0)} spoken in total</span>
        </article>
      </div>

      <div className="two-col-wide">
        <section className="card section">
          <div className="section-head">
            <h2>Recent sessions</h2>
            <Link className="link-quiet" to="/app/progress">
              All progress
            </Link>
          </div>
          {!overview ? (
            <Skeleton lines={3} />
          ) : overview.recentSessions.length === 0 ? (
            <EmptyState
              icon="mic"
              title="No conversations yet"
              body="Your first session will appear here with its real duration and topic."
              action={
                <Link className="btn btn-primary" to="/app/practise">
                  Have your first conversation
                </Link>
              }
            />
          ) : (
            <ul className="session-list">
              {overview.recentSessions.map((session) => (
                <li key={session.id}>
                  <button
                    type="button"
                    className="session-row"
                    onClick={() => navigate(`/app/practise?session=${session.id}`)}
                  >
                    <span className="session-icon" aria-hidden="true">
                      <Icon name="wave" size={18} />
                    </span>
                    <span className="session-main">
                      <strong>{session.topicLabel || 'Practice conversation'}</strong>
                      <small>
                        {relativeDay(session.startedAt)} · {formatDuration(session.durationSeconds)} ·{' '}
                        {session.turnCount} turns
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
            <h2>Try a topic</h2>
          </div>
          <ul className="topic-list">
            {suggestions.map((topic) => (
              <li key={topic}>
                <Link className="topic-row" to={`/app/practise?topic=${encodeURIComponent(topic)}`}>
                  <Icon name="spark" size={16} />
                  <span>{topic}</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="divider" />
          <div className="section-head">
            <h2>Progress snapshot</h2>
          </div>
          <ul className="mini-stats">
            <li>
              <span>Corrections collected</span>
              <strong>{overview?.correctionCount ?? 0}</strong>
            </li>
            <li>
              <span>Corrections practised</span>
              <strong>{overview?.correctionsPractised ?? 0}</strong>
            </li>
            <li>
              <span>Top topic</span>
              <strong>{overview?.topics?.[0]?.label ?? '—'}</strong>
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}
