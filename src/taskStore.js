// src/taskStore.js
import { useSyncExternalStore, useDebugValue } from "react";

// Estado global súper simple
let store = {
  completedCount: 0,
};

const listeners = new Set();

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

// API del "servidor"/store
export function incrementCompletedCount() {
  store = { ...store, completedCount: store.completedCount + 1 };
  emitChange();
}

// API requerida por useSyncExternalStore
function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return store;
}

// Custom hook que usa useSyncExternalStore + useDebugValue
export function useCompletedTasksStore() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot);

  // Esto se ve en React DevTools (custom hook label)
  useDebugValue(snapshot.completedCount, (count) => `completed: ${count}`);

  return snapshot;
}
