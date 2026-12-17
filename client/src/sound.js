// Notification sounds, made in the browser so there are no sound files to load.
// Each note is [frequency in Hz, start in seconds, length in seconds].
const SOUNDS = {
  newOrder: [[880, 0, 0.35], [660, 0.2, 0.5], [880, 0.8, 0.35], [660, 1, 0.5]], // ding-dong, twice
  ready: [[523, 0, 0.3], [659, 0.15, 0.3], [784, 0.3, 0.6]], // rising
  completed: [[784, 0, 0.25], [1047, 0.15, 0.6]], // two short notes
};
const VOLUME = 0.3;

const context = new AudioContext();

// Browsers allow sound only after the first tap, click or key press on the page. Phones also pause it
// when the app is in the background, so this keeps listening.
const unlock = () => (context.state === 'running' ? Promise.resolve() : context.resume());
for (const event of ['click', 'touchend', 'keydown']) document.addEventListener(event, unlock, true);

// Remembered on this device.
export const isSoundOn = () => localStorage.getItem('sound') !== 'off';
export function setSoundOn(on) {
  localStorage.setItem('sound', on ? 'on' : 'off');
}

export function playSound(name) {
  // While blocked, skip the sound: otherwise it would play late, at the next tap.
  if (!isSoundOn() || context.state !== 'running') return;
  for (const [frequency, start, length] of SOUNDS[name]) {
    const at = context.currentTime + start;
    const note = context.createOscillator();
    const volume = context.createGain();
    note.frequency.value = frequency;
    volume.gain.setValueAtTime(0, at);
    volume.gain.linearRampToValueAtTime(VOLUME, at + 0.02);
    volume.gain.exponentialRampToValueAtTime(0.001, at + length);
    note.connect(volume).connect(context.destination);
    note.start(at);
    note.stop(at + length);
  }
}

// For when someone presses a button to hear it.
export const trySound = (name) => unlock().then(() => playSound(name));
