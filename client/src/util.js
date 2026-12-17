export const CATEGORY_LABELS = {
  soups: 'Soups & swallows',
  rice: 'Rice, beans & yam',
  grills: 'Grills',
  sides: 'Sides',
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

// Prices are whole pesewas everywhere except on screen.
export const formatPrice = (pesewas) =>
  `GH₵ ${(pesewas / 100).toLocaleString('en-GH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const toPesewas = (cedis) => Math.round(Number(cedis) * 100);

export const formatDateTime = (iso) =>
  new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export function timeAgo(iso) {
  const minutes = Math.floor((Date.now() - new Date(iso)) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ${minutes % 60} min ago`;
  return new Date(iso).toLocaleDateString('en-GH', { day: 'numeric', month: 'short' });
}
