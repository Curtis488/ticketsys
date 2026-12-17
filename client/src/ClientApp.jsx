import { useState } from 'react';
import Shell from './components/Shell.jsx';
import ChangePassword from './components/ChangePassword.jsx';
import NewOrder, { EMPTY_ORDER } from './components/NewOrder.jsx';
import OrderHistory from './components/OrderHistory.jsx';
import { useDishes } from './useDishes.js';

const PAGES = { new: 'New order', history: 'My orders' };

export default function ClientApp({ user, notice, onLoggedOut }) {
  const [page, setPage] = useState('new');
  const [showNotice, setShowNotice] = useState(true);
  // Kept here so a half-finished order survives a look at another page.
  const [draft, setDraft] = useState(EMPTY_ORDER);
  const { dishes, error, reload } = useDishes(page);

  return (
    <Shell
      title="Restaurant Orders"
      pages={PAGES}
      page={page}
      onPage={setPage}
      userName={user.name}
      onLoggedOut={onLoggedOut}
      accountButton={<button type="button" onClick={() => setPage('password')}>Change password</button>}
    >
      {notice && showNotice && (
        <div className="notice" role="status">
          <span>{notice}</span>
          <button type="button" onClick={() => setShowNotice(false)}>OK</button>
        </div>
      )}
      {page === 'new' && error && <p className="error" role="alert">{error}</p>}
      {page === 'new' && dishes && (
        <NewOrder
          dishes={dishes}
          draft={draft}
          setDraft={setDraft}
          reloadDishes={reload}
          onViewOrders={() => setPage('history')}
        />
      )}
      {page === 'history' && <OrderHistory title={PAGES.history} />}
      {page === 'password' && <ChangePassword email={user.email} />}
    </Shell>
  );
}
