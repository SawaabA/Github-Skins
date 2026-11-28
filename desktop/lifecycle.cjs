// Never force-kill GitHub Desktop: it may be in the middle of a Git operation.
async function closeBeforeApply({ isRunning, confirm, requestClose, wait = ms => new Promise(resolve => setTimeout(resolve, ms)), attempts = 40 }) {
  if (!await isRunning()) return true;
  if (!await confirm()) return false;
  await requestClose();
  for (let i = 0; i < attempts; i++) {
    if (!await isRunning()) return true;
    await wait(250);
  }
  throw new Error('GitHub Desktop has not finished closing. Finish any Git operation or dialog there, then try Apply again. No theme was changed.');
}
module.exports = { closeBeforeApply };
