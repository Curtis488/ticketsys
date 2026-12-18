import { ChevronLeft, ChevronRight } from 'lucide-react';
import { periodLabel } from '../report.js';
import { Button } from './ui/button.jsx';
import { Segmented } from './ui/segmented.jsx';

const PERIODS = { day: 'Day', week: 'Week', month: 'Month', year: 'Year' };

// Without a date, the server picks the period we're in now.
export const CURRENT_DAY = { period: 'day', date: undefined };

// Chooses a day, week, month or year. `view` is the { period, date } asked for; `shown` is the server's
// answer for it, with its dates (null while loading).
export default function PeriodPicker({ view, shown, onChange }) {
  const move = (date) => onChange({ period: view.period, date });
  return (
    <div className="report-controls">
      <Segmented
        label="Period"
        className="max-md:w-full"
        options={PERIODS}
        value={view.period}
        onChange={(period) => onChange({ period })}
      />
      {shown && (
        <div className="report-dates">
          <Button
            variant="outline"
            size="icon"
            aria-label={`Previous ${shown.period}`}
            onClick={() => move(shown.previousDate)}
          >
            <ChevronLeft />
          </Button>
          <strong aria-live="polite">{periodLabel(shown)}</strong>
          <Button
            variant="outline"
            size="icon"
            aria-label={`Next ${shown.period}`}
            disabled={!shown.nextDate}
            onClick={() => move(shown.nextDate)}
          >
            <ChevronRight />
          </Button>
        </div>
      )}
    </div>
  );
}
