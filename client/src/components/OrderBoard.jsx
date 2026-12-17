import { BellRing, ChefHat, PackageCheck } from 'lucide-react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { STATUS_LABELS, timeAgo } from '../util.js';
import PageHead from './PageHead.jsx';
import Ticket, { confirmMove } from './Ticket.jsx';
import { Badge } from './ui/badge.jsx';

const COLUMNS = { new: BellRing, preparing: ChefHat, ready: PackageCheck };

export default function OrderBoard({ orders, error, setStatus }) {
  const move = (order, status) => confirmMove(order, status) && setStatus(order, status);

  return (
    <>
      <PageHead title="Orders" text="Orders in progress. This page updates by itself." />
      {error && <p className="error" role="alert">{error}</p>}
      {orders && (
        <LayoutGroup>
          <div className="board">
            {Object.entries(COLUMNS).map(([status, Icon]) => {
              const column = orders.filter((o) => o.status === status);
              return (
                <section key={status} className={status}>
                  <h2 className="flex items-center gap-2.5 px-1">
                    <Badge variant={status} className="size-9 justify-center rounded-lg p-0 [&_svg]:size-5">
                      <Icon aria-hidden="true" />
                    </Badge>
                    {STATUS_LABELS[status]}
                    <Badge className="count ml-auto bg-card font-sans text-foreground">{column.length}</Badge>
                  </h2>
                  {column.length === 0 && (
                    <p className="muted rounded-xl border border-dashed border-input py-6 text-center">No orders</p>
                  )}
                  {/* A ticket glides to its next column when its status changes. */}
                  <AnimatePresence mode="popLayout" initial={false}>
                    {column.map((o) => (
                      <motion.div
                        key={o.id}
                        layoutId={`order-${o.id}`}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ type: 'spring', bounce: 0.15, duration: 0.45 }}
                      >
                        <Ticket order={o} time={timeAgo(o.createdAt)} isAdmin onMove={move} />
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </section>
              );
            })}
          </div>
        </LayoutGroup>
      )}
    </>
  );
}
