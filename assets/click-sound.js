let audio;

function playClick() {
  if (!window.AudioContext) return;
  audio ??= new AudioContext();

  const play = () => {
    const start = audio.currentTime;
    const end = start + 0.032;
    const tone = audio.createOscillator();
    const gain = audio.createGain();

    tone.type = 'triangle';
    tone.frequency.setValueAtTime(640, start);
    tone.frequency.exponentialRampToValueAtTime(360, end);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.045, start + 0.004);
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
