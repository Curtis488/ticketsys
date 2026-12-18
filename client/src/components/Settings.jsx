import { useState } from 'react';
import { Bell, GraduationCap, LogOut, Palette, Volume2 } from 'lucide-react';
import { isOn, setOn } from '../notifications.js';
import { trySound } from '../sound.js';
import { setThemeChoice, useTheme } from '../theme.js';
import PageHead from './PageHead.jsx';
import { Button } from './ui/button.jsx';
import { Segmented } from './ui/segmented.jsx';
import { Switch } from './ui/switch.jsx';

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
    <div className="settings mx-auto grid max-w-[680px] gap-4">
      <PageHead title="Settings" text="Manage how the app looks and your account." />

      <SettingsCard icon={Palette} title="Theme">
        <Segmented label="Theme" options={THEMES} value={choice} onChange={setThemeChoice} />
      </SettingsCard>

      <Notifications {...notifications} numbersOn={numbersOn} onNumbersOn={onNumbersOn} />

      <SettingsCard icon={GraduationCap} title="Tutorial">
        <p>See the guided tour of the app again.</p>
        <Button variant="outline" data-tour="tutorial" onClick={onTutorial}>Start tutorial</Button>
      </SettingsCard>

      {children}

      <SettingsCard icon={LogOut} title="Log out">
        <p>You&apos;re logged in as {userName === email ? email : `${userName} (${email})`}.</p>
        <Button variant="destructive" onClick={onLogOut}>Log out</Button>
      </SettingsCard>
    </div>
  );
}

export function SettingsCard({ icon: Icon, title, children, ...props }) {
  return (
    <section className="card grid justify-items-start gap-3 wrap-anywhere" {...props}>
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="grid size-9 place-items-center rounded-lg bg-primary-soft text-primary-text">
          <Icon className="size-5" />
        </span>
        <h3>{title}</h3>
      </div>
      {children}
    </section>
  );
}

function Notifications({ text, numbers, sounds, numbersOn, onNumbersOn }) {
  const [soundOn, setSoundOn] = useState(() => isOn('sound'));

  function chooseSound(on) {
    setOn('sound', on);
    setSoundOn(on);
    if (on) trySound(Object.keys(sounds)[0]);
  }

  const row = 'flex items-center justify-between gap-4 border-t py-3 last:pb-0';
  return (
    <SettingsCard icon={Bell} title="Notifications" data-tour="notifications">
      <p>{text}</p>
      <ul className="w-full">
        <li className={row}>
          <label className="w-full flex-row items-center justify-between gap-4">
            <span>
              Number in the menu
              <span className="muted block">{numbers}</span>
            </span>
            <Switch aria-label="Number in the menu" checked={numbersOn} onCheckedChange={onNumbersOn} />
          </label>
        </li>
        <li className={row}>
          <label className="w-full flex-row items-center justify-between gap-4">
            <span>
              Sound
              <span className="muted block">Tap the page once after opening it, or the browser may keep it silent.</span>
            </span>
            <Switch aria-label="Sound" checked={soundOn} onCheckedChange={chooseSound} />
          </label>
        </li>
        {Object.entries(sounds).map(([name, label]) => (
          <li key={name} className={row}>
            <span>{label} sound</span>
            <Button variant="outline" size="sm" aria-label={`Play the ${label.toLowerCase()} sound`} onClick={() => trySound(name)}>
              <Volume2 />
              Play
            </Button>
          </li>
        ))}
      </ul>
    </SettingsCard>
  );
}
