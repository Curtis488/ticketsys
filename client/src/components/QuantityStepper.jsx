import { Minus, Plus, Trash2 } from 'lucide-react';
import { Button } from './ui/button.jsx';

const MAX_QUANTITY = 99;

// `onChange` gets a number from 0 to 99, or '' while the box is empty. 0 means take the dish off.
export default function QuantityStepper({ name, quantity, onChange }) {
  function type(text) {
    const digits = text.replace(/\D/g, '').slice(0, 2);
    // A typed 0 is treated as an empty box, so the dish doesn't vanish while typing.
    onChange(Number(digits) || '');
  }

  return (
    <div className="stepper">
      <Button
        variant="outline"
        size="icon"
        aria-label={quantity > 1 ? `One less ${name}` : `Remove ${name}`}
        onClick={() => onChange(Math.max(Number(quantity) - 1, 0))}
      >
        {quantity > 1 ? <Minus /> : <Trash2 />}
      </Button>
      <input
        aria-label={`Quantity of ${name}`}
        inputMode="numeric"
        required
        title="A quantity from 1 to 99"
        value={quantity}
        onFocus={(e) => e.target.select()}
        onChange={(e) => type(e.target.value)}
      />
      <Button
        variant="outline"
        size="icon"
        aria-label={`One more ${name}`}
        disabled={quantity >= MAX_QUANTITY}
        onClick={() => onChange(Number(quantity) + 1)}
      >
        <Plus />
      </Button>
    </div>
  );
}
