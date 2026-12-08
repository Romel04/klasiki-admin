"use client";

import { useSyncExternalStore } from "react";
import { getCurrentUser, type CurrentUser } from "@/lib/auth/token-store";

const subscribe = () => () => {};

// Hydration-safe read of the signed-in user: null on the server and on the
// first client render, then the stored user right after hydration.
export function useSessionUser(): CurrentUser | null {
  return useSyncExternalStore(subscribe, getCurrentUser, () => null);
}