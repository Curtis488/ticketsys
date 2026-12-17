import { STATUS_LABELS, timeAgo } from '../util.js';
import PageHead from './PageHead.jsx';
import Ticket, { confirmMove } from './Ticket.jsx';

const COLUMNS = ['new', 'preparing', 'ready'];

export default function OrderBoard({ orders, error, setStatus }) {
  const move = (order, status) => confirmMove(order, status) && setStatus(order, status);

  return (
    <>
      <PageHead title="Orders" text="Orders in progress. This page updates by itself." />
      {error && <p className="error" role="alert">{error}</p>}
      {orders && (
        <div className="board">
          {COLUMNS.map((status) => {
            const column = orders.filter((o) => o.status === status);
            return (
              <section key={status} className={status}>
                <h2>{STATUS_LABELS[status]} <span className="count">{column.length}</span></h2>
                {column.length === 0 && <p className="muted">No orders</p>}
                {column.map((o) => <Ticket key={o.id} order={o} time={timeAgo(o.createdAt)} isAdmin onMove={move} />)}
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
