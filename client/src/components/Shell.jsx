import { useState } from 'react';
import { api } from '../api.js';
import { isOn, setOn } from '../notifications.js';
import Settings from './Settings.jsx';
import Tutorial from './Tutorial.jsx';

// Header, navigation, settings and tutorial, shared by the admin and client interfaces.
// `badges` holds the number of new things on a page; 0 shows nothing.
// `notifications` describes this person's notifications for the Settings page.
// `settings` holds extra sections for the Settings page.
// `account` identifies who is logged in, so the tutorial opens by itself once for each person.
export default function Shell({
  className,
  title,
  pages,
  badges,
  page,
  onPage,
  userName,
  email,
  account,
  tutorial,
  notifications,
  settings,
  onLoggedOut,
  children,
}) {
  const [error, setError] = useState('');
  const [numbersOn, setNumbersOn] = useState(() => isOn('numbers'));
  const seenKey = `tutorial-seen-${account}`;
  // The page to go back to when the tutorial ends; null when it isn't showing.
  const [returnPage, setReturnPage] = useState(() => (localStorage.getItem(seenKey) ? null : page));

  function closeTutorial() {
    localStorage.setItem(seenKey, 'yes');
    onPage(returnPage);
    setReturnPage(null);
    window.scrollTo(0, 0);
  }

  function chooseNumbers(on) {
    setOn('numbers', on);
    setNumbersOn(on);
  }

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
              {numbersOn && badges[key] > 0 && <span className="badge">{badges[key]}<span className="sr-only"> new</span></span>}
            </button>
          ))}
        </nav>
        <div className="account">
          <span>{userName}</span>
          <button
            type="button"
            className="settings-button"
            aria-current={page === 'settings' ? 'page' : undefined}
            onClick={() => onPage('settings')}
          >
            <GearIcon />
            Settings
          </button>
        </div>
      </header>
      <main>
        {error && <p className="error" role="alert">{error}</p>}
        {page === 'settings' ? (
          <Settings
            userName={userName}
            email={email}
            notifications={notifications}
            numbersOn={numbersOn}
            onNumbersOn={chooseNumbers}
            onTutorial={() => setReturnPage(page)}
            onLogOut={logOut}
          >
            {settings}
          </Settings>
        ) : (
          children
        )}
      </main>
      {returnPage && <Tutorial steps={tutorial} onPage={onPage} onClose={closeTutorial} />}
    </>
  );
}

function GearIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10.4 5.2L10.6 2.3L13.4 2.3L13.6 5.2L15.7 6.1L17.8 4.1L19.9 6.2L17.9 8.3L18.8 10.4L21.7 10.6L21.7 13.4L18.8 13.6L17.9 15.7L19.9 17.8L17.8 19.9L15.7 17.9L13.6 18.8L13.4 21.7L10.6 21.7L10.4 18.8L8.3 17.9L6.2 19.9L4.1 17.8L6.1 15.7L5.2 13.6L2.3 13.4L2.3 10.6L5.2 10.4L6.1 8.3L4.1 6.2L6.2 4.1L8.3 6.1z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}
