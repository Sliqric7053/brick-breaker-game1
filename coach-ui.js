/* Optional native AI. Do not query browser/model readiness until the person asks. */
window.bindCoach = function ({input, systemPrompt}) {
  const check = document.getElementById('ai-check');
  const button = document.getElementById('ai-run');
  const cancel = document.getElementById('ai-cancel');
  const status = document.getElementById('ai-status');
  const output = document.getElementById('ai-output');
  const model = window.LanguageModel;
  let active, state = 'unchecked';
  if (!window.LocalAI || typeof model?.availability !== 'function' || typeof model?.create !== 'function') {
    status.textContent = 'Local AI is not supported here. The app still works normally.';
    check.disabled = true;
    return;
  }
  check.disabled = false;
  check.addEventListener('click', async () => {
    if (state === 'checking' || active) return;
    state = 'checking';
    check.disabled = true;
    status.textContent = 'Checking local AI. Chrome may prepare or download its model during this check.';
    const next = await LocalAI.availability({language:'en'});
    state = next;
    if (next === 'unavailable') {
      status.textContent = 'Local AI is not ready or supported here. The app still works normally. You can retry the check.';
      check.textContent = 'Retry local AI check';
      check.disabled = false;
      return;
    }
    const moveFocus = document.activeElement === check;
    check.hidden = true;
    button.hidden = false;
    button.disabled = false;
    if (['downloadable', 'downloading'].includes(next)) {
      status.textContent = 'Chrome still needs to prepare its model. When you choose Download & run, it may download the model before generating on this device.';
      button.textContent = 'Download & run';
    } else {
      status.textContent = 'Ready. If you choose Generate, your request runs on this device.';
      button.textContent = 'Generate on device';
    }
    if (moveFocus) button.focus({preventScroll:true});
  });
  cancel.addEventListener('click', () => active?.abort());
  window.addEventListener('pagehide', () => active?.abort());
  button.addEventListener('click', async () => {
    if (active || !['available','downloadable','downloading'].includes(state)) return;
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
      state = 'available';
      button.textContent = 'Generate on device';
    } catch (error) {
      status.textContent = controller.signal.aborted || error.name === 'AbortError' ? 'Suggestion cancelled. Chrome may continue a model download in the background.' : 'The local model did not respond. Check browser support and try again.';
    } finally { active = null;button.disabled = false;cancel.hidden = true; }
  });
};
