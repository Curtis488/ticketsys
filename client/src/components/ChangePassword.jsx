import { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { api } from '../api.js';
import { SettingsCard } from './Settings.jsx';
import { Button } from './ui/button.jsx';

export default function ChangePassword({ email }) {
  const [state, setState] = useState('idle'); // idle, sending or sent
  const [error, setError] = useState('');

  async function send() {
    setState('sending');
    setError('');
    try {
      await api.requestPasswordLink();
      setState('sent');
    } catch (err) {
      setError(err.message);
      setState('idle');
    }
  }

  return (
    <SettingsCard icon={KeyRound} title="Change password" data-tour="password">
      {state === 'sent' ? (
        <p className="success" role="status">
          We sent a link to {email}. Open it within 1 hour to choose a new password. Until then, your password stays the same.
        </p>
      ) : (
        <>
          <p>To confirm it&apos;s you, we&apos;ll email a link to {email}. Open it to choose a new password.</p>
          {error && <p className="error" role="alert">{error}</p>}
          <Button variant="outline" disabled={state === 'sending'} onClick={send}>
            {state === 'sending' ? 'Sending…' : 'Email me a link'}
          </Button>
        </>
      )}
    </SettingsCard>
  );
}
