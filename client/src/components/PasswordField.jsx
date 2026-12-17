import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Button } from './ui/button.jsx';

// `isNew` is for choosing a password, rather than entering an existing one.
export default function PasswordField({ label = 'Password', isNew, value, onChange }) {
  const [visible, setVisible] = useState(false);
  const action = visible ? 'Hide password' : 'Show password';

  return (
    <div className="grid gap-1">
      <label htmlFor="password">{label}</label>
      <div className="relative">
        <input
          className="w-full pr-12"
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
        <Button
          variant="ghost"
          size="icon"
          className="absolute inset-y-0 right-0 my-auto"
          aria-label={action}
          title={action}
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff /> : <Eye />}
        </Button>
      </div>
      {isNew && <span className="muted">At least 8 characters</span>}
    </div>
  );
}
