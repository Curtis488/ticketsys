import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer, ReceiptText } from 'lucide-react';
import { RESTAURANT, TYPE_LABELS, formatAmount, formatDateTime, formatPrice, orderDetails, orderNumber } from '../util.js';
import { Button } from './ui/button.jsx';

// A button that opens the receipt of an order, ready to print.
export default function ReceiptButton({ order }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" data-tour="receipt" onClick={() => setOpen(true)}><ReceiptText aria-hidden="true" />View receipt</Button>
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
    document.title = `Receipt ${orderNumber(order.id)}`;
    return () => {
      document.title = title;
      dialog.close();
    };
  }, [order.id]);

  return createPortal(
    <dialog
      ref={dialogRef}
      className="receipt-dialog"
      aria-label={`Receipt for order ${orderNumber(order.id)}`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <Receipt order={order} />
      <div className="receipt-buttons">
        <Button variant="outline" onClick={onClose}>Close</Button>
        <Button autoFocus onClick={() => window.print()}><Printer aria-hidden="true" />Print receipt</Button>
      </div>
    </dialog>,
    document.body
  );
}

// Only for completed orders, because an order is paid for by the time it is completed.
// Drawn as lines rather than a background, because browsers leave backgrounds out when printing.
function PaidStamp() {
  return (
    <svg className="stamp" viewBox="0 0 200 200" role="img" aria-label="Paid">
      <defs>
        <path id="stamp-top" d="M 28 100 A 72 72 0 0 1 172 100" />
        <path id="stamp-bottom" d="M 18 100 A 82 82 0 0 0 182 100" />
      </defs>
      <g fill="none" stroke="currentColor">
        <circle cx="100" cy="100" r="96" strokeWidth="4" />
        <circle cx="100" cy="100" r="62" strokeWidth="2" />
        <path d="M 84 62 l 11 11 l 22 -24" strokeWidth="7" />
        <path d="M 10 84 H 190 M 10 122 H 190" strokeWidth="3" />
      </g>
      <g fill="currentColor" textAnchor="middle" fontWeight="700">
        <text x="103" y="116" fontSize="37" letterSpacing="6">PAID</text>
        <text fontSize="15" letterSpacing="1"><textPath href="#stamp-top" startOffset="50%">{RESTAURANT.name.toUpperCase()}</textPath></text>
        <text fontSize="15" letterSpacing="1"><textPath href="#stamp-bottom" startOffset="50%">{RESTAURANT.phone}</textPath></text>
      </g>
    </svg>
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
        <div><dt>Order number</dt><dd>#{orderNumber(order.id)}</dd></div>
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
      {order.status === 'completed' && <PaidStamp />}
      <p className="receipt-thanks">Thank you for your order.</p>
    </article>
  );
}
