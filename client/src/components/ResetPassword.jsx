import { useState } from 'react';
import { api } from '../api.js';
import PasswordField from './PasswordField.jsx';
import ThemeButton from './ThemeButton.jsx';

// `onLeave(changed)` goes back to the app.
export default function ResetPassword({ token, onLeave }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.resetPassword(token, password);
      onLeave(true);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <>
      <header>
        <h1>Restaurant Orders</h1>
        <div className="account"><ThemeButton /></div>
      </header>
      <main>
        <form className="card auth" onSubmit={handleSubmit}>
          <h2>Choose a new password</h2>
          <PasswordField label="New password" isNew value={password} onChange={(e) => setPassword(e.target.value)} />
          {error && <p className="error" role="alert">{error}</p>}
          <button type="submit" className="primary" disabled={saving}>Change password</button>
          <p className="auth-links">
            <button type="button" className="link" onClick={() => onLeave(false)}>Keep my current password</button>
          </p>
        </form>
      </main>
    </>
  );
}
