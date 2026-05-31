import { useState, useEffect } from 'react';

export interface LastOrder {
  items: {
    id: string;
    name: string;
    quantity: number;
    price: number;
  }[];
  total: number;
  table?: string | null;
  createdAt: number;
}

const STORAGE_KEY = 'restoflow_last_order';
const EXPIRY_MS = 24 * 60 * 60 * 1000; // 24 Hours

export function useLastOrder() {
  const [lastOrder, setLastOrder] = useState<LastOrder | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed: LastOrder = JSON.parse(saved);
        const age = Date.now() - parsed.createdAt;
        
        if (age < EXPIRY_MS) {
          setLastOrder(parsed);
        } else {
          localStorage.removeItem(STORAGE_KEY);
        }
      } catch (e) {
        console.error('Failed to parse last order');
      }
    }
  }, []);

  const saveOrder = (order: Omit<LastOrder, 'createdAt'>) => {
    const newOrder: LastOrder = {
      ...order,
      createdAt: Date.now(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newOrder));
    setLastOrder(newOrder);
  };

  const clearOrder = () => {
    localStorage.removeItem(STORAGE_KEY);
    setLastOrder(null);
  };

  return { lastOrder, saveOrder, clearOrder };
}
