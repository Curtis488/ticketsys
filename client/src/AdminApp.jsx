import { useState } from 'react';
import Shell from './components/Shell.jsx';
import OrderBoard from './components/OrderBoard.jsx';
import OrderHistory from './components/OrderHistory.jsx';
import MenuEditor from './components/MenuEditor.jsx';
import Reports from './components/Reports.jsx';
import { ADMIN_TUTORIAL } from './tutorials.js';
import { useActiveOrders } from './useActiveOrders.js';
import { useDishes } from './useDishes.js';

const PAGES = { orders: 'Orders', history: 'Order history', reports: 'Reports', menu: 'Edit menu' };

export default function AdminApp({ user, onLoggedOut }) {
  const [page, setPage] = useState('orders');
  const { dishes, error, reload } = useDishes(page);
  const { newCount, ...board } = useActiveOrders();

  return (
    <Shell
      className="admin"
      title="Restaurant Admin"
      pages={PAGES}
      badges={{ orders: newCount }}
      page={page}
      onPage={setPage}
      userName={user.email}
      email={user.email}
      account="admin"
      tutorial={ADMIN_TUTORIAL}
      notifications={{
        text: 'Know when a client makes an order and when one is completed.',
        numbers: 'How many new orders are waiting.',
        sounds: { newOrder: 'New order', completed: 'Order completed' },
      }}
      onLoggedOut={onLoggedOut}
    >
      {page === 'orders' && <OrderBoard {...board} />}
      {page === 'history' && <OrderHistory title={PAGES.history} isAdmin />}
      {page === 'reports' && <Reports />}
      {page === 'menu' && error && <p className="error" role="alert">{error}</p>}
      {page === 'menu' && dishes && <MenuEditor dishes={dishes} reloadDishes={reload} />}
    </Shell>
  );
}
