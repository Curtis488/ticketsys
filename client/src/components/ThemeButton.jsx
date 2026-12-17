import { Moon, Sun } from 'lucide-react';
import { setThemeChoice, useTheme } from '../theme.js';
import { Button } from './ui/button.jsx';

// For the pages without Settings: log in, register and choosing a new password.
export default function ThemeButton({ className }) {
  const { theme } = useTheme();
  const other = theme === 'dark' ? 'light' : 'dark';
  const action = `Switch to ${other} theme`;

  return (
    <Button variant="outline" size="icon" className={className} aria-label={action} title={action} onClick={() => setThemeChoice(other)}>
      {other === 'dark' ? <Moon /> : <Sun />}
    </Button>
  );
}
