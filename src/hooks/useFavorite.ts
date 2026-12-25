import { useSyncExternalStore } from "react";

const prefix = "suitlease:favorite:";
const listeners = new Set<() => void>();
const temporary = new Map<string, boolean>();

function readIds() {
  const ids = new Set<string>();
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(prefix) && localStorage.getItem(key) === "1") {
        ids.add(key.slice(prefix.length));
      }
    }
  } catch {
    // In private browsing the current tab may have only in-memory saves.
  }
  temporary.forEach((saved, id) => saved ? ids.add(id) : ids.delete(id));
  return [...ids].filter(id => /^[a-f0-9]{24}$/i.test(id));
}

let ids = readIds();
function refresh() {
  const next = readIds();
  if (next.length === ids.length && next.every((id, index) => id === ids[index])) return;
  ids = next;
  listeners.forEach(notify => notify());
}

function onStorage(event: StorageEvent) {
  if (!event.key || event.key.startsWith(prefix)) refresh();
}

function subscribe(notify: () => void) {
  if (!listeners.size) {
    window.addEventListener("storage", onStorage);
    refresh();
  }
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
    if (!listeners.size) window.removeEventListener("storage", onStorage);
  };
}

export function setFavorite(id: string, saved: boolean) {
  try {
    if (saved) localStorage.setItem(prefix + id, "1");
    else localStorage.removeItem(prefix + id);
    temporary.delete(id);
  } catch {
    temporary.set(id, saved);
  }
  refresh();
}

export function useSavedIds() {
  return useSyncExternalStore(subscribe, () => ids);
}

export default function useFavorite(id: string) {
  const saved = useSavedIds().includes(id);
  return { saved, toggleSaved: () => setFavorite(id, !saved) };
}
