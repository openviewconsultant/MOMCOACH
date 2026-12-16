'use client';

import { useEffect } from 'react';
import { track } from '@vercel/analytics';

/** Registra la compra una sola vez por orden, aunque se recargue la confirmación. */
export default function PurchaseTracker({ orderId }: { orderId: string }) {
  useEffect(() => {
    const key = `tmc_purchase_${orderId}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
    // El script de Analytics puede no haber cargado todavía en este instante.
    const timer = setTimeout(() => track('purchase'), 500);
    return () => {
      clearTimeout(timer);
      sessionStorage.removeItem(key);
    };
  }, [orderId]);
  return null;
}
