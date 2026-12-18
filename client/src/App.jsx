import { useEffect, useState } from 'react';
import { api } from './api.js';
import AdminApp from './AdminApp.jsx';
import ClientApp from './ClientApp.jsx';
import AuthForm from './components/AuthForm.jsx';
import ResetPassword from './components/ResetPassword.jsx';

// Set when the page was opened from the link in a password email.
const resetTokenInUrl = () =>
  location.pathname === '/reset-password' ? new URLSearchParams(location.search).get('token') : null;

// Picks the interface. The server separately checks every request, so this only decides what to show.
export default function App() {
  const [user, setUser] = useState(undefined); // undefined until we know, null when logged out
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [resetToken, setResetToken] = useState(resetTokenInUrl);

  useEffect(() => {
    api.me().then(setUser, (err) => setError(`Could not reach the server: ${err.message}`));
    // Sent by api.js when the server says the session has ended.
    const signedOut = () => setUser(null);
    window.addEventListener('signed-out', signedOut);
    return () => window.removeEventListener('signed-out', signedOut);
  }, []);

  function leaveReset(changed) {
    history.replaceState(null, '', '/');
    setResetToken(null);
    if (changed) {
      setNotice('Your password has been changed. Log in with the new one.');
      setUser(null);
    }
  }

  function signIn(nextUser, nextNotice = '') {
    setNotice(nextNotice);
    setUser(nextUser);
  }

  if (error) return <main><p className="error" role="alert">{error}</p></main>;
  if (user === undefined) return null;
  if (resetToken) return <ResetPassword token={resetToken} onLeave={leaveReset} />;
  if (user === null) return <AuthForm notice={notice} onSignedIn={signIn} />;

  const onLoggedOut = () => signIn(null);
  if (user.role === 'admin') return <AdminApp user={user} onLoggedOut={onLoggedOut} />;
  // The key gives each account a fresh start, so one person's half-finished order never shows to the next.
  return <ClientApp key={user.id} user={user} notice={notice} onUserChanged={setUser} onLoggedOut={onLoggedOut} />;
}
