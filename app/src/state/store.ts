"use client";
// One shared copy of the app's data for every page. Pages read and change it with useAppData()
// and updateData(), the same as in v1. Since Lab 6 the data comes from Supabase:
// - loadForUser() fills the store after the student signs in (components/AuthGate.tsx). It loads
//   the course catalog first (src/data/catalogClient.ts), since the saved data refers to it.
// - Every updateData() saves the parts that changed, in the background and in order.
// - Hand-added courses are the exception: they stay in this browser's localStorage.
// Before anyone signs in (and in most tests) nothing is saved anywhere.
import { useSyncExternalStore } from "react";
import { ensureCatalog } from "@/data/catalogClient";
import { cleanLoadedData } from "@/lib/setupChecks";
import { type AppData, DEFAULT_DATA, clearManualCourses, loadManualCourses, saveManualCourses } from "./appData";
import { type Backend, supabaseBackend } from "./remote";

export interface StoreStatus {
  /** signed-out: nobody signed in. loading: reading their data. ready: data loaded. error: loading failed. */
  load: "signed-out" | "loading" | "ready" | "error";
  /** The signed-in student's email, shown in the header. */
  email: string | null;
  /** True while changes are still being saved. */
  saving: boolean;
  /** What went wrong with the last load or save, in words the student can read. */
  error: string | null;
}

const SIGNED_OUT: StoreStatus = { load: "signed-out", email: null, saving: false, error: null };

let backend: Backend = supabaseBackend;
let userId: string | null = null;
let current: AppData = DEFAULT_DATA;
let status: StoreStatus = SIGNED_OUT;
let saveQueue: Promise<void> = Promise.resolve();
let pendingSaves = 0;
let loadCount = 0;
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

function setStatus(change: Partial<StoreStatus>) {
  status = { ...status, ...change };
  notify();
}

const browserStorage = () => {
  try {
    return typeof window === "undefined" ? undefined : window.localStorage;
  } catch {
    return undefined; // some privacy settings throw just for touching localStorage
  }
};

const messageOf = (error: unknown) => (error instanceof Error ? error.message : "Something went wrong.");

/** Runs a database task after the ones before it, so saves always happen in order. */
function enqueue(task: () => Promise<void>): void {
  pendingSaves++;
  setStatus({ saving: true });
  saveQueue = saveQueue
    .then(task)
    .catch((error) => setStatus({ error: `${messageOf(error)} Your last change may not be saved; reload to see what is.` }))
    .finally(() => {
      pendingSaves--;
      setStatus({ saving: pendingSaves > 0 });
    });
}

/** The data right now. */
export function getData(): AppData {
  return current;
}

/** Changes some fields, redraws every component that uses the data, and saves the change. */
export function updateData(change: Partial<AppData> | ((data: AppData) => Partial<AppData>)): void {
  const prev = current;
  const patch = typeof change === "function" ? change(prev) : change;
  const next = { ...prev, ...patch };
  current = next;
  notify();

  const uid = userId;
  if (!uid) return;
  if (prev.manualCourses !== next.manualCourses) saveManualCourses(browserStorage(), uid, next.manualCourses);
  enqueue(() => backend.save(uid, prev, next));
}

/** "Start over": forgets everything the student entered. */
export function resetData(): void {
  current = DEFAULT_DATA;
  notify();
  const uid = userId;
  if (!uid) return;
  clearManualCourses(browserStorage(), uid);
  enqueue(() => backend.clear(uid));
}

/** Loads a signed-in student's data. Called again (e.g. "Try again") it starts over cleanly. */
export async function loadForUser(uid: string, email: string | null = null): Promise<void> {
  const thisLoad = ++loadCount;
  userId = null; // nothing is saved until the student's own data is in
  current = DEFAULT_DATA;
  setStatus({ load: "loading", email, error: null });
  try {
    await ensureCatalog();
    const remote = await backend.load(uid);
    if (thisLoad !== loadCount) return; // signed out or switched users while loading
    current = cleanLoadedData({ ...DEFAULT_DATA, ...remote, manualCourses: loadManualCourses(browserStorage(), uid) });
    userId = uid;
    setStatus({ load: "ready" });
  } catch (error) {
    if (thisLoad !== loadCount) return;
    setStatus({ load: "error", error: messageOf(error) });
  }
}

/** After signing out: forget the student's data in memory. What's saved stays saved. */
export function signedOut(): void {
  loadCount++;
  userId = null;
  current = DEFAULT_DATA;
  status = SIGNED_OUT;
  notify();
}

/** Resolves once every change so far has been saved (or failed). */
export function whenSaved(): Promise<void> {
  return saveQueue;
}

export function dismissError(): void {
  setStatus({ error: null });
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Read the app's data in a component. It redraws when the data changes. */
export function useAppData(): AppData {
  return useSyncExternalStore(subscribe, getData, () => DEFAULT_DATA);
}

/** Sign-in, loading, and saving status, for the sign-in gate and the header. */
export function useStoreStatus(): StoreStatus {
  return useSyncExternalStore(subscribe, () => status, () => SIGNED_OUT);
}

const noSubscribe = () => () => {};

/**
 * False while the page is first drawn (server and hydration), true in the browser. Pages are only
 * shown once the student's data is loaded (AuthGate), so this is safe to wait on before redirecting.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(noSubscribe, () => true, () => false);
}

/** For tests only: use a pretend database instead of Supabase. */
export function __setBackendForTests(fake: Backend): void {
  backend = fake;
}

/** For tests only: back to a fresh, signed-out store that saves to Supabase. */
export function __resetStoreForTests(): void {
  backend = supabaseBackend;
  userId = null;
  current = DEFAULT_DATA;
  status = SIGNED_OUT;
  saveQueue = Promise.resolve();
  pendingSaves = 0;
  loadCount++;
  listeners.clear();
}
