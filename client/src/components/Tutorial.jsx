import { useEffect, useRef, useState } from 'react';
import { Button } from './ui/button.jsx';

const GAP = 6; // space between the highlighted part and its frame
const TOP_SPACE = 90; // where the highlighted part is scrolled to, leaving room for the text below it

const sameRect = (a, b) =>
  a === b || (a && b && a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height);

// A guided tour over the real screens. The modal dialog keeps the page behind it from being used by accident.
export default function Tutorial({ steps, onPage, onClose }) {
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState(null);
  const dialogRef = useRef(null);
  const step = steps[index];
  const isLast = index === steps.length - 1;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);

  useEffect(() => {
    if (step.page) onPage(step.page);
    setRect(null);
    if (!step.target) return undefined;

    // Follow the target each frame: it may still be loading, or move when the screen is rotated.
    let frame;
    let scrolledTo = null;
    function follow() {
      const target = document.querySelector(step.target);
      // The menu is always on screen, so there's no need to scroll to it.
      if (target && target !== scrolledTo && !target.closest('header')) {
        scrolledTo = target;
        target.scrollIntoView({ block: 'nearest' });
        window.scrollBy(0, target.getBoundingClientRect().top - TOP_SPACE);
      }
      const box = target?.getBoundingClientRect();
      const next = box?.width
        ? { top: box.top - GAP, left: box.left - GAP, width: box.width + 2 * GAP, height: box.height + 2 * GAP }
        : null;
      setRect((current) => (sameRect(current, next) ? current : next));
      frame = requestAnimationFrame(follow);
    }
    follow();
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onPage is a new function on every render
  }, [step]);

  // Keep the text away from the highlighted part.
  const position = !rect ? 'middle' : rect.top + rect.height / 2 > window.innerHeight / 2 ? 'top' : 'bottom';

  return (
    <dialog
      ref={dialogRef}
      className={rect ? 'tour' : 'tour dimmed'}
      aria-labelledby="tour-title"
      aria-describedby="tour-text"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      {rect && <div className="tour-spot" style={rect} />}
      <div className={`card tour-card ${position}`}>
        <div aria-live="polite">
          <div className="muted">Step {index + 1} of {steps.length}</div>
          <h2 id="tour-title">{step.title}</h2>
          <p id="tour-text">{step.text}</p>
        </div>
        <div className="tour-buttons">
          {!isLast && <Button variant="ghost" className="mr-auto" onClick={onClose}>Skip</Button>}
          <Button variant="outline" disabled={index === 0} onClick={() => setIndex(index - 1)}>Back</Button>
          <Button className="min-w-21" autoFocus onClick={() => (isLast ? onClose() : setIndex(index + 1))}>
            {isLast ? 'Done' : 'Next'}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
