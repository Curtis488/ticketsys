// Steps of the guided tours. `page` is opened for the step, and `target` (a CSS selector) is highlighted.
// A step without a target, or whose target isn't on screen, just shows its text.

export const CLIENT_TUTORIAL = [
  {
    title: 'Welcome!',
    text: 'This short tour shows you how to order food and follow your order. It takes about a minute, and nothing is ordered while you look around.',
  },
  {
    page: 'new',
    target: '.dish-main:not(:disabled)',
    title: 'Choose your food',
    text: 'Select a dish to add it, then use − and + on it, or type a number, to say how many. The buttons above show one kind of food at a time, and Extras has things to add to your food, like more chicken or shito. Dishes marked "Sold out" can\'t be ordered today.',
  },
  {
    page: 'ticket',
    target: '.cart-items, .cart > .muted',
    title: 'Check your ticket',
    text: 'Everything you chose is listed on the Ticket page. Open it with the View ticket button under the dishes, or from the menu at the top (at the bottom on phones). You can still change quantities or remove a dish here.',
  },
  {
    page: 'ticket',
    target: '[aria-label="Order type"]',
    title: 'Dine in, takeaway or delivery',
    text: 'For dine in, enter your table. For Takeaway/Delivery, pick one from the list: takeaway needs only your name, and delivery also needs your phone number and location. You can leave a note for the kitchen too.',
  },
  {
    page: 'ticket',
    target: '.cart button[type="submit"]',
    title: 'Send your order',
    text: 'Check the total, then select Create ticket. Your order goes straight to the kitchen and you get an order number and a receipt.',
  },
  {
    page: 'history',
    target: 'nav [aria-current]',
    title: 'Follow your order',
    text: 'My orders shows everything you\'ve ordered. A number here tells you when an order is ready or completed, and a sound plays when it is ready. The status updates by itself: New, Preparing, Ready, then Completed. View receipt shows the bill, which you can print. You can cancel an order while it is still New.',
  },
  {
    page: 'settings',
    target: '[data-tour="password"]',
    title: 'Change your password',
    text: 'Open Settings to do this. We email you a link to confirm it\'s you. Your password only changes after you open that link and choose a new one.',
  },
  {
    page: 'settings',
    target: '[data-tour="tutorial"]',
    title: 'That\'s it!',
    text: 'Forgot something? Open Settings and select Start tutorial to see this tour again. Settings is also where you change the theme, choose your notifications, and log out.',
  },
];

export const ADMIN_TUTORIAL = [
  {
    title: 'Welcome to the admin side',
    text: 'This short tour shows you how to handle orders and keep the menu up to date. Nothing is changed while you look around.',
  },
  {
    page: 'orders',
    target: '.board section:first-child h2',
    title: 'New orders arrive here',
    text: 'Orders from clients appear under New by themselves, oldest first. The number in the menu is how many are waiting, and a sound plays for each new one. The page refreshes every 5 seconds, so you can leave it open in the kitchen.',
  },
  {
    page: 'orders',
    target: '.board .ticket .actions',
    title: 'Move an order along',
    text: 'Use the buttons on each ticket: Start preparing, Mark ready, then Complete. The client sees each change. View receipt opens the bill to print. If you press the wrong one, use the Back button. Cancel asks you to confirm first.',
  },
  {
    page: 'history',
    target: 'nav [aria-current]',
    title: 'Look back at past orders',
    text: 'Order history lists every order, newest first, with who ordered it, the date, the total and the status. Reopen brings back one that was completed or cancelled by mistake.',
  },
  {
    page: 'reports',
    target: '.report-controls',
    title: 'See how business is going',
    text: 'Reports shows completed orders, money made, and the most and least bought food. Choose day, week, month or year, and use the arrows to look back at earlier ones.',
  },
  {
    page: 'menu',
    target: '.menu-editor > .card',
    title: 'Add a dish',
    text: 'Fill in the name, category and price, then select Add dish. Clients can order it straight away.',
  },
  {
    page: 'menu',
    target: '.menu-rows li',
    title: 'Change a dish',
    text: 'Change the price in its box, or select Edit to change everything else. Switch Available off when a dish runs out, and on again when it\'s back.',
  },
  {
    page: 'settings',
    target: '[data-tour="tutorial"]',
    title: 'That\'s it!',
    text: 'Forgot something? Open Settings and select Start tutorial to see this tour again. Settings is also where you change the theme, choose your notifications, and log out.',
  },
];
