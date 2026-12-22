/* Shared optional UI; the game always works without this browser capability. */
window.bindCoach = function ({input, systemPrompt, idleLabel}) {
  const button = document.getElementById('ai-run');
  const cancel = document.getElementById('ai-cancel');
  const status = document.getElementById('ai-status');
  const output = document.getElementById('ai-output');
  let active, state = 'checking';
  const unavailable = 'Local AI is not ready or supported here. The app still works normally.';
  function showState(next) {
    state = next;
    button.disabled = state === 'unavailable' || state === 'checking';
    if (state === 'unavailable') status.textContent = unavailable;
    else if (['downloadable', 'downloading'].includes(state)) {
      status.textContent = 'Your browser needs a one-time model download. It starts only if you choose Download & run.';
      button.textContent = 'Download & run';
    } else {
      status.textContent = 'Ready. This request runs on your device, not on our servers.';
      button.textContent = idleLabel;
    }
  }
  button.disabled = true;
  if (!window.LocalAI) { showState('unavailable'); return; }
  LocalAI.availability({language:'en'}).then(showState);
  cancel.addEventListener('click', () => active?.abort());
  window.addEventListener('pagehide', () => active?.abort());
  button.addEventListener('click', async () => {
    if (active || state === 'unavailable') return;
    let context;
    try { context = input(); } catch (error) {status.textContent = error.message;return;}
    const controller = new AbortController();
    active = controller;
    button.disabled = true;
    cancel.hidden = false;
    output.hidden = true;
    output.textContent = '';
    status.textContent = 'Starting the browser’s local model…';
    try {
      const result = await LocalAI.run(context, {
        language:'en', signal:controller.signal, systemPrompt,
        onProgress: fraction => {status.textContent = 'Preparing model: ' + Math.round(fraction*100) + '%';}
      });
      output.textContent = result;
      output.hidden = false;
      status.textContent = 'Generated on this device. Suggestions can be wrong.';
      if (state !== 'available') { state = 'available';button.textContent = idleLabel; }
    } catch (error) {
      status.textContent = controller.signal.aborted || error.name === 'AbortError' ? 'Cancelled.' : 'The local model did not respond. Check browser support and try again.';
    } finally { active = null;button.disabled = false;cancel.hidden = true; }
  });
};
