import { useState } from 'react';
import { isOn, setOn } from '../notifications.js';
import { trySound } from '../sound.js';
import { setThemeChoice, useTheme } from '../theme.js';
import PageHead from './PageHead.jsx';

const THEMES = { light: 'Light', dark: 'Dark', device: 'Same as device' };

// `children` are extra sections for one kind of account.
export default function Settings({
  userName,
  email,
  notifications,
  numbersOn,
  onNumbersOn,
  onTutorial,
  onLogOut,
  children,
}) {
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

      <Notifications {...notifications} numbersOn={numbersOn} onNumbersOn={onNumbersOn} />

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

function Notifications({ text, numbers, sounds, numbersOn, onNumbersOn }) {
  const [soundOn, setSoundOn] = useState(() => isOn('sound'));

  function chooseSound(on) {
    setOn('sound', on);
    setSoundOn(on);
    if (on) trySound(Object.keys(sounds)[0]);
  }

  return (
    <section className="card">
      <h3>Notifications</h3>
      <p>{text}</p>
      <ul className="setting-rows">
        <li>
          <div>
            <div className="dish-name">Number in the menu</div>
            <div className="muted">{numbers}</div>
          </div>
          <OnOff label="Number in the menu" on={numbersOn} onChange={onNumbersOn} />
        </li>
        <li>
          <div>
            <div className="dish-name">Sound</div>
            <div className="muted">Tap the page once after opening it, or the browser may keep it silent.</div>
          </div>
          <OnOff label="Sound" on={soundOn} onChange={chooseSound} />
        </li>
        {Object.entries(sounds).map(([name, label]) => (
          <li key={name}>
            <div>{label} sound</div>
            <button type="button" aria-label={`Play the ${label.toLowerCase()} sound`} onClick={() => trySound(name)}>
              Play
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function OnOff({ label, on, onChange }) {
  return (
    <div className="tabs" role="group" aria-label={label}>
      <button type="button" aria-pressed={on} onClick={() => onChange(true)}>On</button>
      <button type="button" aria-pressed={!on} onClick={() => onChange(false)}>Off</button>
    </div>
  );
}
