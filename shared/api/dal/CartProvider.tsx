'use client';
/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

import React, { createContext, useContext, useEffect, useState } from 'react';
import type { MenuItem, Room } from '../contracts/schemas';

export interface CartItem {
  key: string;
  menuItem: MenuItem;
  quantity: number;
  variantLabel?: string;
  unitPriceCents: number;
  modifiers: string[];
  specialInstructions?: string;
}

interface CartContextValue {
  items: CartItem[];
  isCartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addItem: (params: {
    menuItem: MenuItem;
    quantity?: number;
    variantLabel?: string;
    unitPriceCents: number;
    modifiers?: string[];
    specialInstructions?: string;
  }) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
  subtotalCents: number;
  itemCount: number;
  favoriteDishIds: string[];
  toggleFavoriteDish: (id: string) => void;
  compareDishIds: string[];
  toggleCompareDish: (id: string) => void;
  compareRooms: Room[];
  toggleCompareRoom: (room: Room) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isCartOpen, setCartOpen] = useState(false);
  const [favoriteDishIds, setFavoriteDishIds] = useState<string[]>([]);
  const [compareDishIds, setCompareDishIds] = useState<string[]>([]);
  const [compareRooms, setCompareRooms] = useState<Room[]>([]);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const saved = localStorage.getItem('valmont_cart_v2');
        if (saved) setItems(JSON.parse(saved));
      } catch {
        // Ignore
      }
    });
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('valmont_cart_v2', JSON.stringify(items));
    } catch {
      // Ignore
    }
  }, [items]);

  const addItem: CartContextValue['addItem'] = ({
    menuItem,
    quantity = 1,
    variantLabel,
    unitPriceCents,
    modifiers = [],
    specialInstructions,
  }) => {
    const key = `${menuItem.id}::${variantLabel || 'std'}::${modifiers.sort().join(',')}`;
    setItems((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) =>
          i.key === key
            ? {
                ...i,
                quantity: i.quantity + quantity,
                specialInstructions: specialInstructions ?? i.specialInstructions,
              }
            : i
        );
      }
      return [
        ...prev,
        {
          key,
          menuItem,
          quantity,
          variantLabel,
          unitPriceCents,
          modifiers,
          specialInstructions,
        },
      ];
    });
  };

  const updateQuantity = (key: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => i.key !== key));
      return;
    }
    setItems((prev) => prev.map((i) => (i.key === key ? { ...i, quantity } : i)));
  };

  const removeItem = (key: string) => {
    setItems((prev) => prev.filter((i) => i.key !== key));
  };

  const clearCart = () => setItems([]);

  const subtotalCents = items.reduce((sum, i) => sum + i.unitPriceCents * i.quantity, 0);
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);

  const toggleFavoriteDish = (id: string) => {
    setFavoriteDishIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      import('../../firebase/client').then(({ auth }) => {
        if (auth.currentUser && auth.currentUser.emailVerified) {
          import('../adapters/firebase-adapter').then(({ saveFavoriteDishIds }) => {
            void saveFavoriteDishIds(auth.currentUser!.uid, next);
          });
        }
      });
      return next;
    });
  };

  const toggleCompareDish = (id: string) => {
    setCompareDishIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev.slice(-2), id]
    );
  };

  const toggleCompareRoom = (room: Room) => {
    setCompareRooms((prev) =>
      prev.some((r) => r.id === room.id)
        ? prev.filter((r) => r.id !== room.id)
        : [...prev.slice(-2), room]
    );
  };

  return (
    <CartContext.Provider
      value={{
        items,
        isCartOpen,
        setCartOpen,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        subtotalCents,
        itemCount,
        favoriteDishIds,
        toggleFavoriteDish,
        compareDishIds,
        toggleCompareDish,
        compareRooms,
        toggleCompareRoom,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
