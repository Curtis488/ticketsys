// Shown on tickets and receipts.
export const RESTAURANT = { name: 'Restaurant Orders', phone: '0559050979' };

export const CATEGORY_LABELS = {
  soups: 'Soups & swallows',
  rice: 'Rice, beans & yam',
  grills: 'Grills',
  sides: 'Sides',
  extras: 'Extras',
  drinks: 'Drinks',
};

export const TYPE_LABELS = { dine_in: 'Dine in', takeaway: 'Takeaway', delivery: 'Delivery' };

export const STATUS_LABELS = {
  new: 'New',
  preparing: 'Preparing',
  ready: 'Ready',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

// Order numbers have at least 4 digits on screen: 67 is shown as 0067.
export const orderNumber = (id) => String(id).padStart(4, '0');

// Prices are whole pesewas everywhere except on screen.
export const formatAmount = (pesewas) =>
  (pesewas / 100).toLocaleString('en-GH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const formatPrice = (pesewas) => `GH₵ ${formatAmount(pesewas)}`;

export const toPesewas = (cedis) => Math.round(Number(cedis) * 100);

export const formatDateTime = (iso) =>
  new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

// Who an order is for and where it goes, as [label, value] pairs. For dine in, `customer` is the table.
export function orderDetails({ type, customer, clientName, phone, location }) {
  const isDineIn = type === 'dine_in';
  return [
    ['Name', isDineIn ? clientName : customer],
    ['Table', isDineIn && customer.replace(/^table\s+/i, '')],
    ['Phone', phone],
    ['Location', location],
  ].filter(([, value]) => value);
}

export function timeAgo(iso) {
  const minutes = Math.floor((Date.now() - new Date(iso)) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ${minutes % 60} min ago`;
  return new Date(iso).toLocaleDateString('en-GH', { day: 'numeric', month: 'short' });
}
