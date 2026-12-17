// The statuses a client is told about, in order.
const STAGES = ['ready', 'completed'];

// Compares orders with the stages already known, as { orderId: 1 for ready, 2 for completed }.
// `changed` holds the orders that got further; `next` is what is known afterwards.
// An order moved back to the kitchen is forgotten, so the client is told again when it's really ready.
// One that is reopened after completion isn't announced a second time.
export function compareStages(orders, known) {
  const changed = [];
  const next = {};
  for (const { id, status } of orders) {
    const stage = STAGES.indexOf(status) + 1;
    if (!stage) continue;
    const before = known[id] ?? 0;
    if (stage > before) changed.push({ id, status });
    next[id] = Math.max(stage, before);
  }
  return { changed, next };
}
