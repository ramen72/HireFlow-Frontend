"use client";

import { useEffect, useState } from "react";
import { api, getErrorMessage, setOrganizationId } from "./http";
import { useUser } from "./auth";

export type ActiveOrganization = {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  industry?: string | null;
  city?: string | null;
  country?: string | null;
  status: string;
};

type OrganizationPage = {
  items: ActiveOrganization[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
};

export type OrganizationState = {
  organizations: ActiveOrganization[];
  active: ActiveOrganization | null;
  loading: boolean;
  error: string | null;
};

let state: OrganizationState = { organizations: [], active: null, loading: false, error: null };
let requestedFor: string | null = null;
let loadedFor: string | null = null;
let inflight: Promise<void> | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function update(patch: Partial<OrganizationState>) {
  state = { ...state, ...patch };
  emit();
}

function storageKey(userId: string) {
  return `hireflow:org:${userId}`;
}

function readStored(userId: string): string | null {
  try {
    return window.localStorage.getItem(storageKey(userId));
  } catch {
    return null;
  }
}

function persist(userId: string, organizationId: string) {
  try {
    window.localStorage.setItem(storageKey(userId), organizationId);
  } catch {
    // Storage can be unavailable in private browsing; the in-memory selection still works.
  }
}

function selectForUser(userId: string, organizations: ActiveOrganization[]): ActiveOrganization | null {
  const stored = readStored(userId);
  const active = organizations.find((org) => org.id === stored) ?? organizations[0] ?? null;
  if (active) persist(userId, active.id);
  setOrganizationId(active?.id ?? null);
  return active;
}

async function fetchOrganizations(userId: string, force: boolean) {
  if (!force && requestedFor === userId && (loadedFor === userId || state.loading)) return;
  if (inflight && requestedFor === userId) return inflight;

  requestedFor = userId;
  loadedFor = null;
  setOrganizationId(null);
  update({ organizations: [], active: null, loading: true, error: null });

  const promise = (async () => {
    try {
      const data = await api.get<OrganizationPage>("/organizations?limit=100&status=ACTIVE");
      if (requestedFor !== userId) return;
      const organizations = data.items ?? [];
      const active = selectForUser(userId, organizations);
      loadedFor = userId;
      update({ organizations, active, loading: false, error: null });
    } catch (error) {
      if (requestedFor !== userId) return;
      update({ loading: false, error: getErrorMessage(error) });
    }
  })();
  inflight = promise;
  void promise.finally(() => {
    if (inflight === promise) inflight = null;
  });
  return promise;
}

/**
 * Resolves the signed-in user's active organization (first active membership for staff,
 * all active organizations for platform admins) and keeps the API organization header in sync.
 */
export function useActiveOrganization(options: { enabled?: boolean } = {}) {
  const enabled = options.enabled ?? true;
  const { user, ready } = useUser();
  const [snapshot, setSnapshot] = useState<OrganizationState>(state);

  useEffect(() => {
    const sync = () => setSnapshot(state);
    listeners.add(sync);
    sync();
    return () => {
      listeners.delete(sync);
    };
  }, []);

  useEffect(() => {
    if (!enabled || !ready) return;
    if (!user) {
      if (requestedFor !== null) {
        requestedFor = null;
        loadedFor = null;
        inflight = null;
        setOrganizationId(null);
        update({ organizations: [], active: null, loading: false, error: null });
      }
      return;
    }
    void fetchOrganizations(user.id, false);
  }, [enabled, ready, user]);

  function selectOrganization(id: string) {
    if (!user) return;
    const next = state.organizations.find((org) => org.id === id);
    if (!next || next.id === state.active?.id) return;
    persist(user.id, next.id);
    setOrganizationId(next.id);
    update({ active: next });
  }

  function reload() {
    if (user) void fetchOrganizations(user.id, true);
  }

  return { ...snapshot, selectOrganization, reload };
}
