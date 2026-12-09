import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import { apiPost } from '../api.js';
import { Orb } from '../components/Orb.jsx';
import { Field, Icon, Spinner } from '../components/ui.jsx';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

function passwordProblems(value) {
  const problems = [];
  if (value.length < 10) problems.push('at least 10 characters');
  if (!/[a-zA-Z]/.test(value)) problems.push('a letter');
  if (!/[0-9]/.test(value)) problems.push('a number');
  return problems;
}

function AuthLayout({ title, subtitle, children, footer, wide = false }) {
  return (
    <div className="auth">
      <div className="auth-art" aria-hidden="true">
        <Link to="/" className="brand brand-link">
          <span className="brand-mark" aria-hidden="true">
            <span />
          </span>
          <span className="brand-text">
            Lenlang
            <small>internal name</small>
          </span>
        </Link>
        <Orb state="listening" size="lg" />
        <p className="auth-art-copy">
          Your companion is an AI. It listens only while a session is open, and it always tells you when it
          does not understand.
        </p>
      </div>
      <div className={`auth-panel ${wide ? 'auth-panel-wide' : ''}`}>
        <div className="auth-card card">
          <h1>{title}</h1>
          {subtitle ? <p className="muted">{subtitle}</p> : null}
          {children}
        </div>
        {footer ? <div className="auth-footer">{footer}</div> : null}
      </div>
    </div>
  );
}

function PasswordInput({ id, label, value, onChange, error, hint, autoComplete = 'new-password' }) {
  const [visible, setVisible] = useState(false);
  return (
    <Field label={label} id={id} error={error} hint={hint}>
      <span className="input-wrap">
        <input
          id={id}
          className="input"
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
          aria-describedby={error ? `${id}-error` : undefined}
          aria-invalid={error ? 'true' : 'false'}
          required
        />
        <button
          type="button"
          className="input-action"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={visible}
        >
          <Icon name={visible ? 'eye-off' : 'eye'} size={18} />
        </button>
      </span>
    </Field>
  );
}

export function SignUp() {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ displayName: '', email: '', password: '', passwordConfirm: '' });
  const [fields, setFields] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (key) => (value) => setForm((prev) => ({ ...prev, [key]: value }));

  const validate = () => {
    const next = {};
    if (form.displayName.trim().length < 2 || form.displayName.trim().length > 40) {
      next.displayName = 'Use a name between 2 and 40 characters.';
    }
    if (!EMAIL_RE.test(form.email.trim())) next.email = 'Enter a valid email address.';
    const problems = passwordProblems(form.password);
    if (problems.length) next.password = `Password needs ${problems.join(', ')}.`;
    if (form.password !== form.passwordConfirm) next.passwordConfirm = 'The two passwords do not match.';
    setFields(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!validate()) return;
    setBusy(true);
    try {
      await signUp({
        displayName: form.displayName.trim(),
        email: form.email.trim(),
        password: form.password,
        passwordConfirm: form.passwordConfirm,
      });
      navigate('/onboarding', { replace: true });
    } catch (err) {
      setFields(err.data?.fields ?? {});
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Two minutes of setup, then you are talking out loud."
      footer={
        <span>
          Already have an account? <Link to="/signin">Sign in</Link>
        </span>
      }
    >
      <form className="form" onSubmit={submit} noValidate>
        {error ? (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        ) : null}

        <Field label="Display name" id="displayName" error={fields.displayName} hint="How your companion greets you.">
          <input
            id="displayName"
            className="input"
            value={form.displayName}
            onChange={(event) => update('displayName')(event.target.value)}
            autoComplete="name"
            maxLength={40}
            required
          />
        </Field>

        <Field label="Email address" id="email" error={fields.email}>
          <input
            id="email"
            className="input"
            type="email"
            value={form.email}
            onChange={(event) => update('email')(event.target.value)}
            autoComplete="email"
            required
          />
        </Field>

        <PasswordInput
          id="password"
          label="Password"
          value={form.password}
          onChange={update('password')}
          error={fields.password}
          hint="10+ characters, with a letter and a number."
        />
        <ul className="req-list" aria-live="polite">
          {[
            ['At least 10 characters', form.password.length >= 10],
            ['Contains a letter', /[a-zA-Z]/.test(form.password)],
            ['Contains a number', /[0-9]/.test(form.password)],
          ].map(([label, ok]) => (
            <li key={label} className={ok ? 'ok' : ''}>
              <Icon name="check" size={14} /> {label}
            </li>
          ))}
        </ul>

        <PasswordInput
          id="passwordConfirm"
          label="Confirm password"
          value={form.passwordConfirm}
          onChange={update('passwordConfirm')}
          error={fields.passwordConfirm}
        />

        <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={busy}>
          {busy ? (
            <>
              <Spinner label="Creating account" /> Creating account…
            </>
          ) : (
            'Create account'
          )}
        </button>

        <p className="fineprint">
          <Icon name="shield" size={15} />
          Email verification is not enabled in this deployment because no mail provider is configured, so
          your account is usable immediately. Passwords are stored as salted scrypt hashes.
        </p>
      </form>
    </AuthLayout>
  );
}

export function SignIn() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!EMAIL_RE.test(email.trim()) || !password) {
      setError('Enter your email address and password.');
      return;
    }
    setBusy(true);
    try {
      await signIn(email.trim(), password);
      navigate('/app', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Pick up the conversation where you left it."
      footer={
        <span>
          New here? <Link to="/signup">Create an account</Link>
        </span>
      }
    >
      <form className="form" onSubmit={submit} noValidate>
        {error ? (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        ) : null}
        <Field label="Email address" id="signin-email">
          <input
            id="signin-email"
            className="input"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            required
          />
        </Field>
        <PasswordInput
          id="signin-password"
          label="Password"
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
        />
        <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={busy}>
          {busy ? (
            <>
              <Spinner label="Signing in" /> Signing in…
            </>
          ) : (
            'Sign in'
          )}
        </button>
        <Link className="link-quiet" to="/recover">
          Forgot your password?
        </Link>
      </form>
    </AuthLayout>
  );
}

export function Recover() {
  const [email, setEmail] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!EMAIL_RE.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    setBusy(true);
    try {
      const data = await apiPost('/auth/recover', { email: email.trim() });
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="We create a single-use link that expires in an hour."
      footer={
        <span>
          <Link to="/signin">Back to sign in</Link>
        </span>
      }
    >
      {result ? (
        <div className="stack">
          <div className="alert alert-info" role="status">
            {result.message}
          </div>
          {result.resetToken ? (
            <div className="alert alert-warn">
              <strong>Email delivery is not configured.</strong> Instead of sending mail, this deployment
              shows the reset link here:
              <Link className="link-strong" to={`/reset?token=${encodeURIComponent(result.resetToken)}`}>
                Open reset link
              </Link>
            </div>
          ) : null}
          <button type="button" className="btn btn-ghost btn-block" onClick={() => setResult(null)}>
            Use a different email
          </button>
        </div>
      ) : (
        <form className="form" onSubmit={submit} noValidate>
          {error ? (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          ) : null}
          <Field label="Email address" id="recover-email">
            <input
              id="recover-email"
              className="input"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
            />
          </Field>
          <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={busy}>
            {busy ? (
              <>
                <Spinner label="Creating reset link" /> Working…
              </>
            ) : (
              'Create reset link'
            )}
          </button>
        </form>
      )}
    </AuthLayout>
  );
}

export function Reset() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { load } = useAuth();
  const token = params.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [fields, setFields] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    const next = {};
    const problems = passwordProblems(password);
    if (problems.length) next.password = `Password needs ${problems.join(', ')}.`;
    if (password !== confirm) next.passwordConfirm = 'The two passwords do not match.';
    setFields(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      await apiPost('/auth/reset', { token, password, passwordConfirm: confirm });
      await load();
      navigate('/app', { replace: true });
    } catch (err) {
      setFields(err.data?.fields ?? {});
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Choose a new password"
      subtitle="Your other sessions will be signed out."
      footer={
        <span>
          <Link to="/signin">Back to sign in</Link>
        </span>
      }
    >
      {!token ? (
        <div className="alert alert-error" role="alert">
          This link is missing its reset token. Request a new link from the{' '}
          <Link to="/recover">recovery page</Link>.
        </div>
      ) : (
        <form className="form" onSubmit={submit} noValidate>
          {error ? (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          ) : null}
          <PasswordInput
            id="reset-password"
            label="New password"
            value={password}
            onChange={setPassword}
            error={fields.password}
            hint="10+ characters, with a letter and a number."
          />
          <PasswordInput
            id="reset-confirm"
            label="Confirm new password"
            value={confirm}
            onChange={setConfirm}
            error={fields.passwordConfirm}
          />
          <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={busy}>
            {busy ? (
              <>
                <Spinner label="Saving password" /> Saving…
              </>
            ) : (
              'Save password and sign in'
            )}
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
