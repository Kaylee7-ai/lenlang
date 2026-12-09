import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import { Shell } from './components/Shell.jsx';
import { Orb } from './components/Orb.jsx';
import Welcome from './screens/Welcome.jsx';
import { SignIn, SignUp, Recover, Reset } from './screens/AuthScreens.jsx';
import Onboarding from './screens/Onboarding.jsx';
import Home from './screens/Home.jsx';
import Conversation from './screens/Conversation.jsx';
import Vocabulary from './screens/Vocabulary.jsx';
import Progress from './screens/Progress.jsx';
import Profile from './screens/Profile.jsx';

function FullPage({ children }) {
  return (
    <div className="fullpage">
      <Orb state="connecting" size="md" />
      <p className="muted">{children}</p>
    </div>
  );
}

function RequireAuth({ children, allowUnonboarded = false }) {
  const { ready, authenticated, onboarded } = useAuth();
  const location = useLocation();

  if (!ready) return <FullPage>Restoring your session…</FullPage>;
  if (!authenticated) return <Navigate to="/signin" replace state={{ from: location.pathname }} />;
  if (!onboarded && !allowUnonboarded) return <Navigate to="/onboarding" replace />;
  return children;
}

function PublicOnly({ children }) {
  const { ready, authenticated, onboarded } = useAuth();
  if (!ready) return <FullPage>Restoring your session…</FullPage>;
  if (authenticated) return <Navigate to={onboarded ? '/app' : '/onboarding'} replace />;
  return children;
}

export default function App() {
  const { authenticated, onboarded, ready } = useAuth();

  return (
    <Routes>
      <Route
        path="/"
        element={
          ready && authenticated ? <Navigate to={onboarded ? '/app' : '/onboarding'} replace /> : <Welcome />
        }
      />
      <Route
        path="/signup"
        element={
          <PublicOnly>
            <SignUp />
          </PublicOnly>
        }
      />
      <Route
        path="/signin"
        element={
          <PublicOnly>
            <SignIn />
          </PublicOnly>
        }
      />
      <Route
        path="/recover"
        element={
          <PublicOnly>
            <Recover />
          </PublicOnly>
        }
      />
      <Route
        path="/reset"
        element={
          <PublicOnly>
            <Reset />
          </PublicOnly>
        }
      />
      <Route
        path="/onboarding"
        element={
          <RequireAuth allowUnonboarded>
            <Onboarding />
          </RequireAuth>
        }
      />
      <Route
        path="/app"
        element={
          <RequireAuth>
            <Shell>
              <Home />
            </Shell>
          </RequireAuth>
        }
      />
      <Route
        path="/app/practise"
        element={
          <RequireAuth>
            <Shell>
              <Conversation />
            </Shell>
          </RequireAuth>
        }
      />
      <Route
        path="/app/vocabulary"
        element={
          <RequireAuth>
            <Shell>
              <Vocabulary />
            </Shell>
          </RequireAuth>
        }
      />
      <Route
        path="/app/progress"
        element={
          <RequireAuth>
            <Shell>
              <Progress />
            </Shell>
          </RequireAuth>
        }
      />
      <Route
        path="/app/profile"
        element={
          <RequireAuth>
            <Shell>
              <Profile />
            </Shell>
          </RequireAuth>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
