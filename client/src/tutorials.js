// Steps of the guided tours. `page` is opened for the step, and `target` (a CSS selector) is highlighted.
// A step without a target, or whose target isn't on screen, just shows its text.

export const CLIENT_TUTORIAL = [
  {
    title: 'Welcome!',
    text: 'This short tour shows you how to order food and follow your order. It takes about a minute, and nothing is ordered while you look around.',
  },
  {
    page: 'new',
    target: '.dish:has(.dish-main:not(:disabled))',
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
    text: 'Check the total, then select Create ticket. Your order goes straight to the kitchen and you get an order number, like #0012.',
  },
  {
    page: 'history',
    target: 'nav [aria-current]',
    title: 'Follow your order',
    text: 'My orders shows everything you\'ve ordered. Each order moves from New to Preparing, Ready, then Completed, and updates by itself. You can cancel an order while it is still New.',
  },
  {
    page: 'history',
    target: '.history [data-tour="receipt"]',
    title: 'See and print your receipt',
    text: 'Every order in My orders has a View receipt button. The receipt shows the bill, and you can print it or save it as a PDF. Once the order is completed, it has a PAID stamp under the total.',
  },
  {
    page: 'settings',
    target: '[data-tour="notifications"]',
    title: 'Know when your food is ready',
    text: 'While the app is open, a sound plays when your order is ready, and My orders shows a number when one is ready or completed. Turn either one off here.',
  },
  {
    page: 'settings',
    target: '[data-tour="password"]',
    title: 'Change your password',
    text: 'Open Settings to do this. We email you a link to confirm it\'s you. Your password only changes after you open that link and choose a new one. If you can\'t log in, select Forgot password? on the login page.',
  },
  {
    page: 'settings',
    target: '[data-tour="tutorial"]',
    title: 'That\'s it!',
    text: 'Forgot something? Open Settings and select Start tutorial to see this tour again. Settings is also where you change your name, choose a light or dark theme, and log out.',
  },
];

export const ADMIN_TUTORIAL = [
  {
    title: 'Welcome to the admin side',
    text: 'This short tour shows you how to handle orders, check your sales and keep the menu up to date. Nothing is changed while you look around.',
  },
  {
    page: 'orders',
    target: '.board section:first-child h2',
    title: 'New orders arrive here',
    text: 'Orders from clients appear under New by themselves, oldest first. The page refreshes every 5 seconds, so you can leave it open in the kitchen.',
  },
  {
    page: 'orders',
    target: '.board .ticket',
    title: 'What a ticket shows',
    text: 'Each ticket has the order number, the customer\'s name or table, the food, any notes and the total. Delivery orders also show the location and phone number, and you can tap the number to call.',
  },
  {
    page: 'orders',
    target: '.board .ticket .actions',
    title: 'Move an order along',
    text: 'Use the buttons on each ticket: Start preparing, Mark ready, then Complete. The client sees each change. If you press the wrong one, use the Back button. Cancel asks you to confirm first.',
  },
  {
    page: 'orders',
    target: '.board [data-tour="receipt"]',
    title: 'Print a receipt',
    text: 'View receipt on any ticket opens the bill, ready to print. Once you complete the order, its receipt has a PAID stamp under the total. You can still open it later from Order history.',
  },
  {
    page: 'history',
    target: '.report-controls',
    title: 'Look back at past orders',
    text: 'Order history shows the orders made in a day, week, month or year, newest first. Use the arrows to see earlier ones. Order numbers keep counting up and never restart. Reopen brings back one that was completed or cancelled by mistake.',
  },
  {
    page: 'reports',
    target: '.report-controls',
    title: 'See how business is going',
    text: 'Reports shows completed and cancelled orders, money made, a sales chart, a short analysis, and the most and least bought food. Choose day, week, month or year, and use the arrows to look back at earlier ones.',
  },
  {
    page: 'menu',
    target: '.menu-editor > .card',
    title: 'Add a dish',
    text: 'Fill in the name, category and price, add a photo if you have one, then select Add dish. Use the Extras category for things added to a meal, like more chicken or shito. Clients can order it straight away.',
  },
  {
    page: 'menu',
    target: '.menu-rows li',
    title: 'Change a dish',
    text: 'Change the price in its box, or select Edit to change everything else, including the photo. Switch Available off when a dish runs out, and on again when it\'s back.',
  },
  {
    page: 'settings',
    target: '[data-tour="notifications"]',
    title: 'Hear new orders',
    text: 'A sound plays for each new order and each completed one, and Orders shows how many new ones are waiting. Turn the sounds or the number off here.',
  },
  {
    page: 'settings',
    target: '[data-tour="tutorial"]',
    title: 'That\'s it!',
    text: 'Forgot something? Open Settings and select Start tutorial to see this tour again. Settings is also where you choose a light or dark theme, and log out.',
  },
];
