import { Link } from 'react-router-dom';
import { Orb } from '../components/Orb.jsx';
import { Badge, Icon } from '../components/ui.jsx';

const FEATURES = [
  {
    icon: 'mic',
    title: 'Hands-free by default',
    body: 'Start once, then just talk. Your companion listens, replies out loud and picks the conversation back up on its own.',
  },
  {
    icon: 'spark',
    title: 'Corrections with manners',
    body: 'Gentle fixes after you finish, or the full debrief at the end. You choose how much coaching you want.',
  },
  {
    icon: 'chart',
    title: 'Only real numbers',
    body: 'Every minute, word and topic on your progress page comes from a session you actually had.',
  },
];

export default function Welcome() {
  return (
    <div className="welcome">
      <header className="welcome-top">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <span />
          </span>
          <span className="brand-text">
            Lenlang
            <small>internal name</small>
          </span>
        </div>
        <Link className="btn btn-quiet" to="/signin">
          Sign in
        </Link>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <Badge tone="cyan">AI conversation partner · never a human</Badge>
          <h1>
            Speak a new language
            <span className="grad"> out loud, tonight.</span>
          </h1>
          <p className="lead">
            Lenlang pairs you with a friendly AI companion for live spoken conversations. It asks real
            follow-up questions, slows down when you ask, explains tricky expressions in your own language
            and never makes you feel silly for pausing.
          </p>

          <div className="hero-actions">
            <Link className="btn btn-primary btn-lg" to="/signup">
              Start learning
              <Icon name="arrow" size={18} />
            </Link>
            <Link className="btn btn-ghost btn-lg" to="/signin">
              I already have an account
            </Link>
          </div>

          <p className="fineprint">
            <Icon name="shield" size={15} />
            Your microphone is only captured during a session you start, and you can end it at any moment.
            The companion is always AI, and it will tell you so.
          </p>
        </div>

        <div className="hero-visual" aria-hidden="false">
          <Orb state="listening" size="xl" />
          <div className="hero-orbit-caption">
            <span className="dot-live" aria-hidden="true" />
            Listening only while a session is open
          </div>
        </div>
      </section>

      <section className="feature-grid">
        {FEATURES.map((feature) => (
          <article className="card feature" key={feature.title}>
            <span className="feature-icon" aria-hidden="true">
              <Icon name={feature.icon} size={20} />
            </span>
            <h2>{feature.title}</h2>
            <p>{feature.body}</p>
          </article>
        ))}
      </section>

      <section className="card welcome-note">
        <h2>Honest about what is live today</h2>
        <p>
          This build ships with a labelled <strong>demo conversation engine</strong>: scripted practice
          turns, real browser speech recognition and browser speech output. Live model replies switch on
          as soon as a voice provider is configured on the server — the app shows you which mode you are
          in before every session.
        </p>
        <ul className="tick-list">
          <li>
            <Icon name="check" size={16} /> Spanish, French, German, Italian, Portuguese, English, Dutch,
            Swedish, Polish, Japanese, Korean, Mandarin and Hindi have demo scripts.
          </li>
          <li>
            <Icon name="check" size={16} /> Other languages stay selectable but clearly marked as needing a
            provider.
          </li>
        </ul>
      </section>

      <footer className="welcome-footer">
        <span>Temporary internal project name · brand identity undecided</span>
        <Link to="/signup">Create an account</Link>
      </footer>
    </div>
  );
}
