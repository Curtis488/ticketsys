import { useState } from 'react';
import { api } from '../api.js';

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
    <section className="card" data-tour="password">
      <h3>Change password</h3>
      {state === 'sent' ? (
        <p className="success" role="status">
          We sent a link to {email}. Open it within 1 hour to choose a new password. Until then, your password stays the same.
        </p>
      ) : (
        <>
          <p>To confirm it&apos;s you, we&apos;ll email a link to {email}. Open it to choose a new password.</p>
          {error && <p className="error" role="alert">{error}</p>}
          <button type="button" disabled={state === 'sending'} onClick={send}>
            {state === 'sending' ? 'Sending…' : 'Email me a link'}
          </button>
        </>
      )}
    </section>
  );
}
