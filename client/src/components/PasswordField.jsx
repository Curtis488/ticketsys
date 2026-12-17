import { useState } from 'react';

// `isNew` is for choosing a password, rather than entering an existing one.
export default function PasswordField({ label = 'Password', isNew, value, onChange }) {
  const [visible, setVisible] = useState(false);
  const action = visible ? 'Hide password' : 'Show password';

  return (
    <div className="password">
      <label htmlFor="password">{label}</label>
      <div className="password-field">
        <input
          id="password"
          name="password"
          type={visible ? 'text' : 'password'}
          required
          minLength={isNew ? 8 : undefined}
          maxLength={200}
          autoComplete={isNew ? 'new-password' : 'current-password'}
          autoCapitalize="none"
          spellCheck={false}
          value={value}
          onChange={onChange}
        />
        <button type="button" aria-label={action} title={action} onClick={() => setVisible(!visible)}>
          <EyeIcon crossed={visible} />
        </button>
      </div>
      {isNew && <span className="muted">At least 8 characters</span>}
    </div>
  );
}

function EyeIcon({ crossed }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2 12c2.5-4.5 6-6.8 10-6.8s7.5 2.3 10 6.8c-2.5 4.5-6 6.8-10 6.8S4.5 16.5 2 12z" />
      <circle cx="12" cy="12" r="3.2" />
      {crossed && <path d="M4 20 20 4" />}
    </svg>
  );
}
