export function openStorage() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('olife-mvp-01', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('tasks', { keyPath: 'id' });
      request.result.createObjectStore('outbox', { keyPath: 'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function loadState(database) {
  const transaction = database.transaction(['tasks', 'outbox'], 'readonly');
  const tasks = transaction.objectStore('tasks').getAll();
  const pending = transaction.objectStore('outbox').count();
  return completed(transaction).then(() => ({ tasks: tasks.result, pending: pending.result }));
}

export function recordChange(database, task, action) {
  const transaction = database.transaction(['tasks', 'outbox'], 'readwrite');
  const tasks = transaction.objectStore('tasks');
  if (action === 'delete') tasks.delete(task.id);
  else tasks.put(task);
  transaction.objectStore('outbox').add({ id: crypto.randomUUID(), action, task });
  return completed(transaction);
}

function completed(transaction) {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error ?? new Error('Storage transaction aborted'));
  });
}
