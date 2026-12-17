import { useState } from 'react';
import { api } from '../api.js';
import PasswordField from './PasswordField.jsx';
import AuthLayout from './AuthLayout.jsx';
import { Button } from './ui/button.jsx';

const MODES = {
  login: { title: 'Log in', submit: 'Log in' },
  register: { title: 'Create an account', submit: 'Register' },
  forgot: { title: 'Forgot password', submit: 'Email me a link' },
};

export default function AuthForm({ notice, onSignedIn }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [message, setMessage] = useState(notice);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (name) => (e) => setForm((f) => ({ ...f, [name]: e.target.value }));
  const { name, email, password } = form;

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      if (mode === 'login') {
        onSignedIn(await api.login({ email, password }));
        return;
      }
      if (mode === 'register') {
        const { user, emailSent } = await api.register({ name, email, password });
        onSignedIn(
          user,
          emailSent
            ? `Your account has been created. We sent a welcome email to ${user.email}.`
            : 'Your account has been created, but we could not send the welcome email.'
        );
        return;
      }
      await api.requestPasswordLink(email);
      setMessage(`If ${email} has an account, we sent it a link to choose a new password. It works for 1 hour.`);
    } catch (err) {
      setError(err.message);
    }
    setSaving(false);
  }

  function switchMode(next) {
    setMode(next);
    setError('');
    setMessage('');
    setForm((f) => ({ ...f, password: '' }));
  }
  const switchButton = (next, label) => (
    <Button variant="link" size="inline" onClick={() => switchMode(next)}>{label}</Button>
  );

  return (
    <AuthLayout title={MODES[mode].title} onSubmit={handleSubmit}>
      {message && <p className="success" role="status">{message}</p>}
      {mode === 'register' && (
        <label>
          Name <input name="name" value={name} onChange={set('name')} required maxLength={100} autoComplete="name" />
        </label>
      )}
      <label>
        Email
        <input
          name="email"
          type="email"
          value={email}
          onChange={set('email')}
          required
          maxLength={255}
          autoComplete="email"
        />
      </label>
      {mode !== 'forgot' && (
        <PasswordField key={mode} isNew={mode === 'register'} value={password} onChange={set('password')} />
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <Button type="submit" size="lg" disabled={saving}>{MODES[mode].submit}</Button>
      {mode === 'login' ? (
        <p className="flex flex-wrap justify-between">
          {switchButton('register', 'Create an account')}
          {switchButton('forgot', 'Forgot password?')}
        </p>
      ) : (
        <p className="flex flex-wrap justify-between">{switchButton('login', 'Back to log in')}</p>
      )}
    </AuthLayout>
  );
}
