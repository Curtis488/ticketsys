// The notification choices in Settings: 'numbers' in the menu and 'sound'. Both start on.
// Remembered on this device.
export const isOn = (name) => localStorage.getItem(name) !== 'off';
export const setOn = (name, on) => localStorage.setItem(name, on ? 'on' : 'off');
