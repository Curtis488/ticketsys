import { useState } from 'react';
import { BookOpenText, ChartColumn, ClipboardList, History, ReceiptText, Settings as SettingsIcon, Utensils } from 'lucide-react';
import { motion } from 'motion/react';
import { api } from '../api.js';
import { isOn, setOn } from '../notifications.js';
import { cn } from '../lib/utils.js';
import { Logo } from './Brand.jsx';
import Settings from './Settings.jsx';
import Tutorial from './Tutorial.jsx';
import { Button } from './ui/button.jsx';

const PAGE_ICONS = {
  new: Utensils,
  ticket: ReceiptText,
  history: History,
  orders: ClipboardList,
  reports: ChartColumn,
  menu: BookOpenText,
};

// Header, navigation, settings and tutorial, shared by the admin and client interfaces.
// `badges` holds the number of new things on a page; 0 shows nothing.
// `notifications` describes this person's notifications for the Settings page.
// `settings` holds extra sections for the Settings page.
// `account` identifies who is logged in, so the tutorial opens by itself once for each person.
export default function Shell({
  isAdmin,
  title,
  pages,
  badges,
  page,
  onPage,
  userName,
  email,
  account,
  tutorial,
  notifications,
  settings,
  onLoggedOut,
  children,
}) {
  const [error, setError] = useState('');
  const [numbersOn, setNumbersOn] = useState(() => isOn('numbers'));
  const seenKey = `tutorial-seen-${account}`;
  // The page to go back to when the tutorial ends; null when it isn't showing.
  const [returnPage, setReturnPage] = useState(() => (localStorage.getItem(seenKey) ? null : page));

  function closeTutorial() {
    localStorage.setItem(seenKey, 'yes');
    onPage(returnPage);
    setReturnPage(null);
    window.scrollTo(0, 0);
  }

  function chooseNumbers(on) {
    setOn('numbers', on);
    setNumbersOn(on);
  }

  async function logOut() {
    try {
      await api.logout();
      onLoggedOut();
    } catch (err) {
      setError(`Could not log out: ${err.message}`);
    }
  }

  return (
    <>
      <header className={cn('z-20 text-white md:sticky md:top-0', isAdmin ? 'bg-[var(--admin-header)]' : 'bg-[var(--header)]')}>
        <div className="mx-auto flex max-w-[1280px] items-center gap-4 px-3 lg:gap-8 py-2.5 md:px-4 lg:px-6">
          <div className="flex items-center gap-3">
            <Logo />
            <h1 className="max-md:text-lg md:max-lg:text-lg">{title}</h1>
          </div>
          {/* In a bar at the bottom of the screen on phones. */}
          <nav
            className={cn(
              'max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-20 flex gap-1 max-md:border-t max-md:border-white/15 max-md:px-1 max-md:pb-[env(safe-area-inset-bottom)]',
              isAdmin ? 'max-md:bg-[var(--admin-header)]' : 'max-md:bg-[var(--header)]'
            )}
          >
            {Object.entries(pages).map(([key, label]) => (
              <NavButton
                key={key}
                icon={PAGE_ICONS[key]}
                label={label}
                count={numbersOn ? badges[key] : 0}
                current={page === key}
                onClick={() => onPage(key)}
              />
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-4">
            <span className="hidden text-[#d5deec] min-[1180px]:block">{userName}</span>
            <Button variant="header" aria-current={page === 'settings' ? 'page' : undefined} onClick={() => onPage('settings')}>
              <SettingsIcon />
              Settings
            </Button>
          </div>
        </div>
        <div className="kente" />
      </header>
      <main>
        {error && <p className="error" role="alert">{error}</p>}
        <motion.div key={page} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
          {page === 'settings' ? (
            <Settings
              userName={userName}
              email={email}
              notifications={notifications}
              numbersOn={numbersOn}
              onNumbersOn={chooseNumbers}
              onTutorial={() => setReturnPage(page)}
              onLogOut={logOut}
            >
              {settings}
            </Settings>
          ) : (
            children
          )}
        </motion.div>
      </main>
      {returnPage && <Tutorial steps={tutorial} onPage={onPage} onClose={closeTutorial} />}
    </>
  );
}

function NavButton({ icon: Icon, label, count, current, onClick }) {
  return (
    <button
      type="button"
      aria-current={current ? 'page' : undefined}
      onClick={onClick}
      className={cn(
        'relative flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors hover:text-white max-md:min-h-16 max-md:flex-1 max-md:flex-col max-md:gap-0.5 max-md:text-[13px] md:h-11 md:px-3 md:hover:bg-white/10',
        current ? 'text-white' : 'text-[#c3cee0]'
      )}
    >
      <Icon className="size-[22px] md:max-lg:hidden lg:size-[18px]" aria-hidden="true" />
      <span className="whitespace-nowrap">{label}</span>
      {count > 0 && (
        <motion.span
          key={count}
          initial={{ scale: 0.4 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 500, damping: 18 }}
          className="min-w-[22px] rounded-full bg-[#c62828] px-1.5 text-center text-[13px] leading-[22px] font-bold text-white max-md:absolute max-md:top-1 max-md:left-1/2 max-md:ml-1"
        >
          {count}<span className="sr-only"> new</span>
        </motion.span>
      )}
      {current && <motion.span layoutId="nav-line" className="absolute inset-x-2 h-[3px] rounded-full bg-gold max-md:top-0 md:bottom-0" />}
    </button>
  );
}
