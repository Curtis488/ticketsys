import { useState } from 'react';
import { isSoundOn, setSoundOn, trySound } from '../sound.js';
import { setThemeChoice, useTheme } from '../theme.js';
import PageHead from './PageHead.jsx';

const THEMES = { light: 'Light', dark: 'Dark', device: 'Same as device' };

// `children` are extra sections for one kind of account.
export default function Settings({ userName, email, sound, onTutorial, onLogOut, children }) {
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

      <SoundSettings sound={sound} />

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

// Only the sound can be turned off; the numbers in the menu always show.
function SoundSettings({ sound }) {
  const [on, setOn] = useState(isSoundOn);

  function choose(next) {
    setSoundOn(next);
    setOn(next);
    if (next) trySound(sound.name);
  }

  return (
    <section className="card">
      <h3>Notification sound</h3>
      <p>{sound.text} The number in the menu shows either way.</p>
      <div className="tabs" role="group" aria-label="Notification sound">
        <button type="button" aria-pressed={on} onClick={() => choose(true)}>On</button>
        <button type="button" aria-pressed={!on} onClick={() => choose(false)}>Off</button>
      </div>
    </section>
  );
}
