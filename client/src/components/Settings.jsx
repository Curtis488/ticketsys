import { setThemeChoice, useTheme } from '../theme.js';
import PageHead from './PageHead.jsx';

const THEMES = { light: 'Light', dark: 'Dark', device: 'Same as device' };

// `children` are extra sections for one kind of account.
export default function Settings({ userName, email, onTutorial, onLogOut, children }) {
  const { choice } = useTheme();

  return (
    <div className="settings">
      <PageHead title="Settings" text="Manage how the app looks and your account." />

      <section className="card">
        <h3>Theme</h3>
        <div className="tabs" role="group" aria-label="Theme">
          {Object.entries(THEMES).map(([key, label]) => (
            <button key={key} type="button" aria-pressed={choice === key} onClick={() => setThemeChoice(key)}>
              {label}
            </button>
          ))}
        </div>
      </section>

      <section className="card">
        <h3>Tutorial</h3>
        <p>See the guided tour of the app again.</p>
        <button type="button" data-tour="tutorial" onClick={onTutorial}>Start tutorial</button>
      </section>

      {children}

      <section className="card">
        <h3>Log out</h3>
        <p>You&apos;re logged in as {userName === email ? email : `${userName} (${email})`}.</p>
        <button type="button" className="danger" onClick={onLogOut}>Log out</button>
      </section>
    </div>
  );
}
