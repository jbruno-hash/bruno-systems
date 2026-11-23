"use client";
// One shared copy of the app's data for every page, saved to localStorage on each change.
// Pages read and change it with useAppData(). React's useSyncExternalStore keeps every
// component in step and avoids the server/browser mismatch: the server (which can't see
// localStorage) draws the defaults, then the browser swaps in the saved data.
import { useSyncExternalStore } from "react";
import { type AppData, DEFAULT_DATA, STORAGE_KEY, clearData, loadData, saveData } from "./appData";

const browserStorage = () => (typeof window === "undefined" ? undefined : safeLocalStorage());

function safeLocalStorage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined; // some privacy settings throw just for touching localStorage
  }
}

let current: AppData | null = null;
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

/** The data right now, loaded from localStorage the first time it's asked for. */
export function getData(): AppData {
  if (current === null) current = loadData(browserStorage());
  return current;
}

/** Changes some fields, saves, and redraws every component that uses the data. */
export function updateData(change: Partial<AppData> | ((data: AppData) => Partial<AppData>)): void {
  const data = getData();
  const patch = typeof change === "function" ? change(data) : change;
  current = { ...data, ...patch };
  saveData(browserStorage(), current);
  notify();
}

/** "Start over": forgets everything the student entered. */
export function resetData(): void {
  clearData(browserStorage());
  current = DEFAULT_DATA;
  notify();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  // If the student has the app open in two tabs, a change in one shows up in the other.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;
    current = loadData(browserStorage());
    notify();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Read the app's data in a component. It redraws when the data changes. */
export function useAppData(): AppData {
  return useSyncExternalStore(subscribe, getData, () => DEFAULT_DATA);
}

const noSubscribe = () => () => {};

/**
 * False while the page is first drawn (server and hydration), true once the browser's saved data
 * is available. Wait for it before redirecting based on saved data.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(noSubscribe, () => true, () => false);
}

/** For tests only: forget the in-memory copy so the next read comes from localStorage again. */
export function __resetStoreForTests(): void {
  current = null;
  listeners.clear();
}
