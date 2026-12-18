import { useState } from 'react';
import { UserRound } from 'lucide-react';
import { api } from '../api.js';
import { SettingsCard } from './Settings.jsx';
import { Button } from './ui/button.jsx';

export default function ChangeName({ name, onChanged }) {
  const [value, setValue] = useState(name);
  const [state, setState] = useState('idle'); // idle, saving or saved
  const [error, setError] = useState('');
  const isNew = value.trim() !== '' && value.trim() !== name;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!isNew) return;
    setState('saving');
    setError('');
    try {
      const user = await api.changeName(value);
      onChanged(user);
      setValue(user.name);
      setState('saved');
    } catch (err) {
      setError(err.message);
      setState('idle');
    }
  }

  return (
    <SettingsCard icon={UserRound} title="Your name" data-tour="name">
      <form className="grid w-full justify-items-start gap-3" onSubmit={handleSubmit}>
        <label className="w-full">
          Name
          <input
            value={value}
            required
            maxLength={100}
            autoComplete="name"
            onChange={(e) => {
              setValue(e.target.value);
              setState('idle');
            }}
          />
        </label>
        <p className="muted">The restaurant sees this name on dine-in orders. Takeaway and delivery orders use the name you type on the ticket.</p>
        {error && <p className="error" role="alert">{error}</p>}
        {state === 'saved' && <p className="success" role="status">Your name has been changed.</p>}
        <Button type="submit" variant="outline" disabled={!isNew || state === 'saving'}>
          {state === 'saving' ? 'Saving…' : 'Save name'}
        </Button>
      </form>
    </SettingsCard>
  );
}
