import { useState } from 'react';
import Shell from './components/Shell.jsx';
import ChangeName from './components/ChangeName.jsx';
import ChangePassword from './components/ChangePassword.jsx';
import NewOrder from './components/NewOrder.jsx';
import OrderHistory from './components/OrderHistory.jsx';
import OrderTicket from './components/OrderTicket.jsx';
import { Button } from './components/ui/button.jsx';
import { CLIENT_TUTORIAL } from './tutorials.js';
import { useDraft } from './useDraft.js';
import { useOrderUpdates } from './useOrderUpdates.js';
import { useDishes } from './useDishes.js';

export default function ClientApp({ user, notice, onUserChanged, onLoggedOut }) {
  const [page, setPage] = useState('new');
  const [showNotice, setShowNotice] = useState(true);
  // Kept here so a half-finished order survives a look at another page.
  const order = useDraft();
  const { dishes, error, reload } = useDishes(page);

  const updates = useOrderUpdates(user.id, page === 'history');

  const pages = {
    new: 'New order',
    ticket: order.itemCount ? `Ticket (${order.itemCount})` : 'Ticket',
    history: 'My orders',
  };

  function openPage(next) {
    setPage(next);
    window.scrollTo(0, 0);
  }

  return (
    <Shell
      title="Restaurant Orders"
      pages={pages}
      badges={{ history: updates }}
      page={page}
      onPage={openPage}
      userName={user.name}
      email={user.email}
      account={user.id}
      tutorial={CLIENT_TUTORIAL}
      notifications={{
        text: 'Know when your order is ready.',
        numbers: 'How many of your orders became ready or completed since you last looked.',
        sounds: { ready: 'Order ready' },
      }}
      onLoggedOut={onLoggedOut}
      settings={
        <>
          <ChangeName name={user.name} onChanged={onUserChanged} />
          <ChangePassword email={user.email} />
        </>
      }
    >
      {notice && showNotice && (
        <div
          role="status"
          className="mb-5 flex items-center justify-between gap-3 rounded-xl border bg-primary-soft px-4 py-2.5 wrap-anywhere"
        >
          <span>{notice}</span>
          <Button variant="outline" size="sm" onClick={() => setShowNotice(false)}>OK</Button>
        </div>
      )}
      {(page === 'new' || page === 'ticket') && error && <p className="error" role="alert">{error}</p>}
      {page === 'new' && dishes && (
        <NewOrder userName={user.name} dishes={dishes} order={order} onViewTicket={() => openPage('ticket')} />
      )}
      {page === 'ticket' && dishes && (
        <OrderTicket
          dishes={dishes}
          order={order}
          reloadDishes={reload}
          onViewMenu={() => openPage('new')}
          onViewOrders={() => openPage('history')}
        />
      )}
      {page === 'history' && <OrderHistory title={pages.history} />}
    </Shell>
  );
}
