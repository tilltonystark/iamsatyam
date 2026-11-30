let audio;

// Browsers only let sound start after the visitor interacts. Wake the audio up on the
// first press (pointerdown/keydown fire before click), so the very first click is heard.
function wake() {
  if (!window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state !== 'running') audio.resume().catch(() => {});
}

function playClick() {
  wake();
  if (!audio) return;

  const play = () => {
    // A hair of lead time so a freshly woken context doesn't swallow the start of the sound.
    const start = audio.currentTime + 0.01;
    const end = start + 0.036;
    const tone = audio.createOscillator();
    const gain = audio.createGain();

    tone.type = 'triangle';
    tone.frequency.setValueAtTime(640, start);
    tone.frequency.exponentialRampToValueAtTime(360, end);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.08, start + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    tone.connect(gain);
    gain.connect(audio.destination);
    tone.onended = () => gain.disconnect();
    tone.start(start);
    tone.stop(end);
  };

  if (audio.state === 'running') play();
  else audio.resume().then(play, () => {});
}

['pointerdown', 'keydown'].forEach(type => addEventListener(type, e => { if (e.isTrusted) wake(); }, { capture: true, passive: true }));

document.addEventListener('click', event => {
  const target = event.target;
  if (!event.isTrusted || !(target instanceof Element)) return;

  // A trusted click on a dialog that just closed came from its dismissible backdrop.
  if (target instanceof HTMLDialogElement && !target.open) {
    playClick();
    return;
  }

  const control = target.closest('a[href], button, summary, input:is([type="button"], [type="submit"], [type="reset"], [type="checkbox"], [type="radio"]), [role="button"], [role="link"]');
  if (control && !control.matches(':disabled') && !control.closest('[aria-disabled="true"]')) playClick();
});

document.addEventListener('cancel', event => {
  if (event.isTrusted && event.target instanceof HTMLDialogElement) playClick();
}, { capture: true });
