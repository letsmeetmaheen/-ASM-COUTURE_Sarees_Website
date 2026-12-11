"use client";
import { createContext, useCallback, useContext, useState, useTransition } from "react";
import { addToCartAction, getCartAction, setQtyAction } from "@/app/actions/cart";
import type { CartLine } from "@/server/cart";

type Ctx = {
  count: number; open: boolean; lines: CartLine[]; subtotal: number; pending: boolean; toast: string | null;
  setOpen: (v: boolean) => void; add: (variantId: string, qty?: number, opts?: { open?: boolean }) => Promise<boolean>; setQty: (variantId: string, qty: number) => void; refresh: () => Promise<void>;
};
const CartCtx = createContext<Ctx | null>(null);
export const useCart = () => useContext(CartCtx)!;

export function CartProvider({ initialCount, children }: { initialCount: number; children: React.ReactNode }) {
  const [count, setCount] = useState(initialCount);
  const [open, setOpenState] = useState(false);
  const [lines, setLines] = useState<CartLine[]>([]);
  const [subtotal, setSubtotal] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const refresh = useCallback(async () => {
    const c = await getCartAction();
    setLines(c.lines); setCount(c.count); setSubtotal(c.subtotal);
  }, []);
  const setOpen = useCallback((v: boolean) => { setOpenState(v); if (v) refresh(); }, [refresh]);
  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(null), 3500); };

  const add = useCallback(async (variantId: string, qty = 1, opts: { open?: boolean } = {}) => {
    const r = await addToCartAction(variantId, qty);
    if (r.error) { flash(r.error); return false; }
    setCount("count" in r ? r.count ?? 0 : 0);
    await refresh();
    if (opts.open !== false) setOpenState(true);
    return true;
  }, [refresh]);
  const setQty = useCallback((variantId: string, qty: number) => start(async () => { await setQtyAction(variantId, qty); await refresh(); }), [refresh]);

  return <CartCtx.Provider value={{ count, open, lines, subtotal, pending, toast, setOpen, add, setQty, refresh }}>{children}</CartCtx.Provider>;
}
