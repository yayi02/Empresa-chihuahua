'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Customer } from './types';

const HOLDER_KEY = 'chh_holder';
const CUSTOMER_KEY = 'chh_customer';

export function getHolderId(): string {
  try {
    let id = localStorage.getItem(HOLDER_KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(HOLDER_KEY, id);
    }
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

export function useCustomer() {
  const [customer, setCustomerState] = useState<Customer | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(CUSTOMER_KEY);
      if (raw) setCustomerState(JSON.parse(raw));
    } catch {

    }
    setReady(true);
  }, []);

  const save = useCallback((c: Customer | null) => {
    setCustomerState(c);
    try {
      if (c) localStorage.setItem(CUSTOMER_KEY, JSON.stringify(c));
      else localStorage.removeItem(CUSTOMER_KEY);
    } catch {
    }
  }, []);

  return { customer, save, ready };
}
