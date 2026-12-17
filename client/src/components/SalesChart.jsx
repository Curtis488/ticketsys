import { useState } from 'react';
import { motion } from 'motion/react';
import { longLabel, shortLabel } from '../report.js';
import { formatAmount, formatPrice } from '../util.js';

const LABEL_EVERY = { day: 4, week: 1, month: 5, year: 1 };

// Round numbers for the scale, from 0 to at least `max` pesewas.
function scale(max) {
  const rough = Math.max(max, 100) / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].find((n) => n * power >= rough) * power;
  const ticks = [];
  for (let value = 0; value < max + step; value += step) ticks.push(value);
  return ticks;
}

// Money made in each hour, day or month of the period.
export default function SalesChart({ period, buckets }) {
  const [active, setActive] = useState(null);
  const ticks = scale(Math.max(...buckets.map((b) => b.revenue)));
  const top = ticks.at(-1);
  const shown = buckets[active];

  return (
    <>
      <div className="chart" role="img" aria-label="Bar chart of sales. The same figures are in the table below it.">
        <div className="chart-scale">
          {ticks.map((t) => (
            <span key={t} style={{ bottom: `${(t / top) * 100}%` }}>
              {t === 0 || t >= 100 ? (t / 100).toLocaleString('en-GH') : formatAmount(t)}
            </span>
          ))}
        </div>
        <div className="chart-plot" onPointerLeave={() => setActive(null)}>
          {ticks.map((t) => <i key={t} className="chart-line" style={{ bottom: `${(t / top) * 100}%` }} />)}
          {buckets.map((b, i) => (
            <div
              key={b.start}
              className={`chart-column${i === active ? ' active' : ''}`}
              onPointerEnter={() => setActive(i)}
              onPointerDown={() => setActive(i)}
            >
              {b.revenue > 0 && (
                <motion.div
                  className="chart-bar"
                  style={{ height: `${(b.revenue / top) * 100}%` }}
                  initial={{ scaleY: 0 }}
                  animate={{ scaleY: 1 }}
                  transition={{ duration: 0.45, ease: 'easeOut' }}
                />
              )}
              {i % LABEL_EVERY[period] === 0 && <span className="chart-label">{shortLabel(period, b.start)}</span>}
            </div>
          ))}
          {shown && (
            <div
              className="chart-tip"
              style={active < buckets.length / 2
                ? { left: `${((active + 1) / buckets.length) * 100}%` }
                : { right: `${(1 - active / buckets.length) * 100}%` }}
            >
              <strong>{formatPrice(shown.revenue)}</strong>
              <span>{longLabel(period, shown.start)}</span>
              <span>{shown.orders} completed</span>
            </div>
          )}
        </div>
      </div>
      <details>
        <summary>Show as a table</summary>
        <table className="report-table">
          <thead><tr><th>Time</th><th>Orders</th><th>Sales (GH₵)</th></tr></thead>
          <tbody>
            {buckets.filter((b) => b.orders > 0).map((b) => (
              <tr key={b.start}>
                <td>{longLabel(period, b.start)}</td>
                <td>{b.orders}</td>
                <td>{formatAmount(b.revenue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}
