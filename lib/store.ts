"use client";

/**
 * Browser-side demo state (localStorage) until auth, saved homes and leads move to the API.
 * - user: set by the demo login (OTP is not sent yet)
 * - saved: project slugs on the wishlist
 * - enquiries: leads this browser submitted, shown in My account
 * - recent: project slugs this browser opened, newest first (Recently viewed)
 */

import { useSyncExternalStore } from "react";

export interface Prefs {
  budget?: string;
  types?: string[];
  areas?: string[];
}
export interface User {
  name: string;
  phone: string;
  whatsapp: boolean;
  onboarded: boolean;
  prefs?: Prefs;
}
export interface Enquiry {
  id: string;
  kind: string;
  project?: string;
  unit?: string;
  when?: string;
  createdAt: string;
  status: "New";
}

interface State {
  user: User | null;
  saved: string[];
  enquiries: Enquiry[];
  recent: string[];
  /** city picked in the header location toggle; undefined = Bangalore (the pilot city) */
  city?: string;
}

const KEY = "pg_state_v1";
const EMPTY: State = { user: null, saved: [], enquiries: [], recent: [] };
let state: State = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) state = { ...EMPTY, ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
}

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  load();
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useStore<T>(select: (s: State) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => {
      load();
      return select(state);
    },
    () => select(EMPTY)
  );
}

export const store = {
  get: () => {
    load();
    return state;
  },
  login(user: Omit<User, "onboarded"> & { onboarded?: boolean }) {
    const prev = state.user;
    set({ user: { ...user, onboarded: user.onboarded ?? (prev?.phone === user.phone ? prev.onboarded : false), prefs: prev?.phone === user.phone ? prev.prefs : undefined } });
  },
  logout() {
    set({ user: null });
  },
  finishOnboarding(prefs?: Prefs) {
    if (state.user) set({ user: { ...state.user, onboarded: true, prefs: prefs ?? state.user.prefs } });
  },
  toggleSaved(slug: string) {
    set({ saved: state.saved.includes(slug) ? state.saved.filter((s) => s !== slug) : [...state.saved, slug] });
  },
  addRecent(slug: string) {
    if (state.recent[0] === slug) return;
    set({ recent: [slug, ...state.recent.filter((s) => s !== slug)].slice(0, 12) });
  },
  clearRecent() {
    set({ recent: [] });
  },
  setCity(city: string) {
    set({ city });
  },
  addEnquiry(e: Enquiry) {
    set({ enquiries: [e, ...state.enquiries] });
  },
};
