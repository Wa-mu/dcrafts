"use client";
import { useMemo, useSyncExternalStore } from "react";
import { basketKey, parseBasket, type BasketEntry } from "@/lib/basket";
function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener("dcrafts-basket", onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener("dcrafts-basket", onChange);
  };
}
function snapshot() {
  try {
    return localStorage.getItem(basketKey) || "[]";
  } catch {
    return "[]";
  }
}
export function useBasket() {
  const raw = useSyncExternalStore(subscribe, snapshot, () => null);
  const items = useMemo(() => parseBasket(raw), [raw]);
  return { items, loaded: raw !== null };
}
export function saveBasket(items: BasketEntry[]) {
  try {
    if (items.length) localStorage.setItem(basketKey, JSON.stringify(items));
    else localStorage.removeItem(basketKey);
    window.dispatchEvent(new Event("dcrafts-basket"));
    return true;
  } catch {
    return false;
  }
}
