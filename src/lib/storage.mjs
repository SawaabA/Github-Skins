// Request success is not enough: the transaction can still abort (e.g. quota).
export function commitStoreWrite(database, storeName, write) {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(storeName, 'readwrite');
    transaction.oncomplete = () => resolve();
    transaction.onabort = transaction.onerror = () => reject(transaction.error ?? new Error('Local storage write failed.'));
    try { write(transaction.objectStore(storeName)); }
    catch (error) {
      try { transaction.abort(); } catch { /* Already inactive. */ }
      reject(error);
    }
  });
}

export function nativeButtons(result, busy) {
  return { applyDisabled: busy || !result.ok, restoreDisabled: busy || !result.ok || !result.installed,
    reopenDisabled: busy || !result.ok };
}
