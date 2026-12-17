import { useEffect, useState } from 'react';
import { Banknote, Calculator, ChevronLeft, ChevronRight, CircleCheck, CircleX, Lightbulb } from 'lucide-react';
import { motion } from 'motion/react';
import { api } from '../api.js';
import { analyse, periodLabel } from '../report.js';
import { formatAmount, formatPrice } from '../util.js';
import PageHead from './PageHead.jsx';
import SalesChart from './SalesChart.jsx';
import { Badge } from './ui/badge.jsx';
import { Button } from './ui/button.jsx';
import { Segmented } from './ui/segmented.jsx';

const REFRESH_MS = 30000;
const PERIODS = { day: 'Day', week: 'Week', month: 'Month', year: 'Year' };
const LIST_LENGTH = 5;

export default function Reports() {
  // Without a date, the server reports on the period we're in now.
  const [view, setView] = useState({ period: 'day', date: undefined });
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const next = await api.report(view.period, view.date);
        if (cancelled) return;
        setReport(next);
        setError('');
      } catch (err) {
        if (!cancelled) setError(`Could not load the report: ${err.message}`);
      }
    }
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [view]);

  const move = (date) => setView({ period: view.period, date });

  return (
    <div className="reports">
      <PageHead title="Reports" text="Completed orders, sales and popular food. Orders count on the day they are completed." />
      <div className="report-controls">
        <Segmented
          label="Period"
          className="max-md:w-full"
          options={PERIODS}
          value={view.period}
          onChange={(period) => setView({ period })}
        />
        {report && (
          <div className="report-dates">
            <Button
              variant="outline"
              size="icon"
              aria-label={`Previous ${report.period}`}
              onClick={() => move(report.previousDate)}
            >
              <ChevronLeft />
            </Button>
            <strong aria-live="polite">{periodLabel(report)}</strong>
            <Button
              variant="outline"
              size="icon"
              aria-label={`Next ${report.period}`}
              disabled={!report.nextDate}
              onClick={() => move(report.nextDate)}
            >
              <ChevronRight />
            </Button>
          </div>
        )}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {report && <Report report={report} />}
    </div>
  );
}

function Report({ report }) {
  const { period, orders, revenue, cancelled, buckets, dishes } = report; // dishes come most bought first
  const most = dishes.filter((d) => d.quantity > 0).slice(0, LIST_LENGTH);
  const least = dishes.slice(most.length).reverse().slice(0, LIST_LENGTH);

  return (
    <>
      <dl className="report-tiles">
        <Tile icon={CircleCheck} look="ready" label="Completed orders" value={orders} />
        <Tile icon={Banknote} look="new" label="Money made" value={formatPrice(revenue)} />
        <Tile icon={Calculator} look="preparing" label="Average order" value={orders ? formatPrice(revenue / orders) : '–'} />
        <Tile icon={CircleX} look="cancelled" label="Cancelled orders" value={cancelled} />
      </dl>
      {orders === 0 ? (
        <p className="card muted">No completed orders in this {period}.</p>
      ) : (
        <>
          <section className="card">
            <h3>Sales (GH₵)</h3>
            <SalesChart key={`${period}${report.from}`} period={period} buckets={buckets} />
          </section>
          <section className="card">
            <h3>Analysis</h3>
            <ul className="analysis">
              {analyse(report).map((line) => (
                <li key={line}><Lightbulb className="mt-1 size-4 shrink-0 text-amber" aria-hidden="true" /><span>{line}</span></li>
              ))}
            </ul>
          </section>
          <div className="report-foods">
            <DishBars title="Most bought" dishes={most} max={most[0].quantity} />
            <DishBars title="Least bought" dishes={least} max={most[0].quantity} />
          </div>
          <details className="card">
            <summary>All food and drinks</summary>
            <table className="report-table">
              <thead><tr><th>Name</th><th>Sold</th><th>Sales (GH₵)</th></tr></thead>
              <tbody>
                {dishes.map((d) => (
                  <tr key={d.id}><td>{d.name}</td><td>{d.quantity}</td><td>{formatAmount(d.revenue)}</td></tr>
                ))}
              </tbody>
            </table>
          </details>
        </>
      )}
    </>
  );
}

function Tile({ icon: Icon, look, label, value }) {
  return (
    <div className="card">
      <dt>
        <Badge variant={look} aria-hidden="true" className="mb-2.5 flex size-10 justify-center rounded-xl p-0 [&_svg]:size-5">
          <Icon />
        </Badge>
        {label}
      </dt>
      <dd>{value}</dd>
    </div>
  );
}

// Both lists share one scale, so their bars can be compared.
function DishBars({ title, dishes, max }) {
  return (
    <section className="card">
      <h3>{title}</h3>
      <ul className="dish-bars">
        {dishes.map((d) => (
          <li key={d.id}>
            <div className="cart-line"><span>{d.name}</span><span>{d.quantity} sold</span></div>
            <motion.div
              className="dish-bar"
              style={{ width: `${(d.quantity / max) * 100}%` }}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
