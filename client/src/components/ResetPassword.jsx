import { useState } from 'react';
import { api } from '../api.js';
import PasswordField from './PasswordField.jsx';
import AuthLayout from './AuthLayout.jsx';
import { Button } from './ui/button.jsx';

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
    <AuthLayout title="Choose a new password" onSubmit={handleSubmit}>
      <PasswordField label="New password" isNew value={password} onChange={(e) => setPassword(e.target.value)} />
      {error && <p className="error" role="alert">{error}</p>}
      <Button type="submit" size="lg" disabled={saving}>Change password</Button>
      <p className="flex flex-wrap justify-between">
        <Button variant="link" size="inline" onClick={() => onLeave(false)}>Keep my current password</Button>
      </p>
    </AuthLayout>
  );
}
