import { useState } from 'react';
import { api } from '../api.js';

// Header, navigation and log out, shared by the admin and client interfaces.
export default function Shell({ className, title, pages, page, onPage, userName, accountButton, onLoggedOut, children }) {
  const [error, setError] = useState('');

  async function logOut() {
    try {
      await api.logout();
      onLoggedOut();
    } catch (err) {
      setError(`Could not log out: ${err.message}`);
    }
  }

  return (
    <>
      <header className={className}>
        <h1>{title}</h1>
        <nav>
          {Object.entries(pages).map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-current={page === key ? 'page' : undefined}
              onClick={() => onPage(key)}
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="account">
          <span>{userName}</span>
          {accountButton}
          <button type="button" onClick={logOut}>Log out</button>
        </div>
      </header>
      <main>
        {error && <p className="error" role="alert">{error}</p>}
        {children}
      </main>
    </>
  );
}
