import { useCallback, useSyncExternalStore } from 'react';

const KEY = 'fieldos.sidebar';
const listeners = new Set<() => void>();
let current: boolean | null = null;

function notify() {
  listeners.forEach((listener) => listener());
}

function read(): boolean {
  if (current !== null) return current;
  let value = false;
  try {
    value = window.localStorage.getItem(KEY) === 'collapsed';
  } catch {
    value = false;
  }
  current = value;
  return value;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  function onStorage(event: StorageEvent) {
    if (event.key === KEY) {
      current = null;
      notify();
    }
  }
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

export function useSidebarCollapsed(): [boolean, () => void] {
  const collapsed = useSyncExternalStore(subscribe, read, () => false);
  const toggle = useCallback(() => {
    current = !read();
    try {
      window.localStorage.setItem(KEY, current ? 'collapsed' : 'open');
    } catch {
      // Storage is blocked, so the choice lasts for this visit only.
    }
    notify();
  }, []);
  return [collapsed, toggle];
}