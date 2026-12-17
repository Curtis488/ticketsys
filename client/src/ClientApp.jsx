import { useState } from 'react';
import Shell from './components/Shell.jsx';
import ChangePassword from './components/ChangePassword.jsx';
import NewOrder from './components/NewOrder.jsx';
import OrderHistory from './components/OrderHistory.jsx';
import OrderTicket from './components/OrderTicket.jsx';
import { CLIENT_TUTORIAL } from './tutorials.js';
import { useDraft } from './useDraft.js';
import { useOrderUpdates } from './useOrderUpdates.js';
import { useDishes } from './useDishes.js';

export default function ClientApp({ user, notice, onLoggedOut }) {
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
        text: 'Know when your order is ready and when it is completed.',
        numbers: 'How many of your orders have news since you last looked.',
        sounds: { ready: 'Order ready', completed: 'Order completed' },
      }}
      onLoggedOut={onLoggedOut}
      settings={<ChangePassword email={user.email} />}
    >
      {notice && showNotice && (
        <div className="notice" role="status">
          <span>{notice}</span>
          <button type="button" onClick={() => setShowNotice(false)}>OK</button>
        </div>
      )}
      {(page === 'new' || page === 'ticket') && error && <p className="error" role="alert">{error}</p>}
      {page === 'new' && dishes && (
        <NewOrder dishes={dishes} order={order} onViewTicket={() => openPage('ticket')} />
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
