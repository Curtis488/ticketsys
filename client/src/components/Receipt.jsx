import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { RESTAURANT, TYPE_LABELS, formatAmount, formatDateTime, formatPrice, orderDetails } from '../util.js';

// A button that opens the receipt of an order, ready to print.
export default function ReceiptButton({ order, className }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>View receipt</button>
      {open && <ReceiptDialog order={order} onClose={() => setOpen(false)} />}
    </>
  );
}

// Placed directly in <body>, so the print styles can hide the rest of the app.
function ReceiptDialog({ order, onClose }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog.open) dialog.showModal();
    // Browsers suggest the page title as the file name when saving as PDF.
    const title = document.title;
    document.title = `Receipt ${order.id}`;
    return () => {
      document.title = title;
      dialog.close();
    };
  }, [order.id]);

  return createPortal(
    <dialog
      ref={dialogRef}
      className="receipt-dialog"
      aria-label={`Receipt for order ${order.id}`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <Receipt order={order} />
      <div className="receipt-buttons">
        <button type="button" onClick={onClose}>Close</button>
        <button type="button" className="primary" autoFocus onClick={() => window.print()}>Print receipt</button>
      </div>
    </dialog>,
    document.body
  );
}

function Receipt({ order }) {
  return (
    <article className="receipt">
      <div className="receipt-head">
        <h2>{RESTAURANT.name}</h2>
        <p>Tel: {RESTAURANT.phone}</p>
      </div>
      {order.status === 'cancelled' && <p className="receipt-cancelled">CANCELLED</p>}
      <dl className="details">
        <div><dt>Order number</dt><dd>#{order.id}</dd></div>
        <div><dt>Date</dt><dd>{formatDateTime(order.createdAt)}</dd></div>
        <div><dt>Order type</dt><dd>{TYPE_LABELS[order.type]}</dd></div>
        {orderDetails(order).map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
        ))}
      </dl>
      <table>
        <thead>
          <tr><th>Item</th><th>Qty</th><th>Price</th><th>Amount</th></tr>
        </thead>
        <tbody>
          {order.items.map((i) => (
            <tr key={i.dishId}>
              <td>{i.name}</td>
              <td>{i.quantity}</td>
              <td>{formatAmount(i.price)}</td>
              <td>{formatAmount(i.price * i.quantity)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="cart-line total"><span>Total</span><span>{formatPrice(order.total)}</span></p>
      <p className="receipt-thanks">Thank you for your order.</p>
    </article>
  );
}
