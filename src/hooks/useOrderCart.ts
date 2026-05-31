import { useState } from 'react';

export interface CartItem {
  id: string;
  name: string;
  price: number;
  qty: number;
}

export const useOrderCart = () => {
  const [cart, setCart] = useState<Record<string, CartItem>>({});

  const updateQty = (product: any, delta: number) => {
    setCart((prev) => {
      const newCart = { ...prev };
      const current = newCart[product.id] || { id: product.id, name: product.nameAr || product.name, price: product.price, qty: 0 };
      const newQty = Math.max(0, current.qty + delta);
      
      if (newQty === 0) {
        delete newCart[product.id];
      } else {
        newCart[product.id] = { ...current, qty: newQty };
      }
      return newCart;
    });
  };

  const cartItems = Object.values(cart) as CartItem[];
  const totalItems = cartItems.reduce((acc: number, item: CartItem) => acc + item.qty, 0);
  const totalPrice = cartItems.reduce((acc: number, item: CartItem) => acc + (item.price * item.qty), 0);

  return { cart, cartItems, updateQty, totalItems, totalPrice };
};
