import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { analyse, periodLabel } from '../report.js';
import { formatAmount, formatPrice } from '../util.js';
import PageHead from './PageHead.jsx';
import SalesChart from './SalesChart.jsx';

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
        <div className="tabs" role="group" aria-label="Period">
          {Object.entries(PERIODS).map(([key, label]) => (
            <button key={key} type="button" aria-pressed={view.period === key} onClick={() => setView({ period: key })}>
              {label}
            </button>
          ))}
        </div>
        {report && (
          <div className="report-dates">
            <button type="button" aria-label={`Previous ${report.period}`} onClick={() => move(report.previousDate)}>‹</button>
            <strong aria-live="polite">{periodLabel(report)}</strong>
            <button
              type="button"
              aria-label={`Next ${report.period}`}
              disabled={!report.nextDate}
              onClick={() => move(report.nextDate)}
            >
              ›
            </button>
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
        <div className="card"><dt>Completed orders</dt><dd>{orders}</dd></div>
        <div className="card"><dt>Money made</dt><dd>{formatPrice(revenue)}</dd></div>
        <div className="card"><dt>Average order</dt><dd>{orders ? formatPrice(revenue / orders) : '–'}</dd></div>
        <div className="card"><dt>Cancelled orders</dt><dd>{cancelled}</dd></div>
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
            <ul className="analysis">{analyse(report).map((line) => <li key={line}>{line}</li>)}</ul>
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

// Both lists share one scale, so their bars can be compared.
function DishBars({ title, dishes, max }) {
  return (
    <section className="card">
      <h3>{title}</h3>
      <ul className="dish-bars">
        {dishes.map((d) => (
          <li key={d.id}>
            <div className="cart-line"><span>{d.name}</span><span>{d.quantity} sold</span></div>
            <div className="dish-bar" style={{ width: `${(d.quantity / max) * 100}%` }} />
          </li>
        ))}
      </ul>
    </section>
  );
}
