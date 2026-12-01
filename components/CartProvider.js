"use client";

import { createContext, useContext, useEffect, useState } from "react";

const CartContext = createContext(null);
const STORAGE_KEY = "rabbitland_cart_v1";

// Each cart line has a key: the product slug, or "slug:stage:sex" for rabbits.
const keyOf = (i) => i.key || i.slug;

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);

  // Load cart from localStorage on first mount (client only)
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch (e) {
      console.error("Could not read saved cart:", e);
    } finally {
      setLoaded(true);
    }
  }, []);

  // Persist cart whenever it changes
  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (e) {
      console.error("Could not save cart:", e);
    }
  }, [items, loaded]);

  /**
   * Add to cart. For rabbits pass a ready-made line:
   * { key, slug, name, price, unit, category, image, stock, stage, sex }
   */
  function addItem(product, quantity = 1) {
    const key = keyOf(product);
    // Respect tracked stock (null/undefined = not tracked)
    const cap = product.stock ?? Infinity;
    setItems((prev) => {
      const existing = prev.find((i) => keyOf(i) === key);
      if (existing) {
        return prev.map((i) =>
          keyOf(i) === key
            ? { ...i, stock: product.stock ?? null, quantity: Math.min(cap, i.quantity + quantity) }
            : i
        );
      }
      return [
        ...prev,
        {
          key,
          slug: product.slug,
          name: product.name,
          price: product.price,
          unit: product.unit,
          category: product.category,
          image: product.image,
          stock: product.stock ?? null,
          stage: product.stage || null,
          sex: product.sex || null,
          quantity: Math.min(cap, quantity),
        },
      ];
    });
  }

  function updateQuantity(key, quantity) {
    setItems((prev) =>
      quantity <= 0
        ? prev.filter((i) => keyOf(i) !== key)
        : prev.map((i) =>
            keyOf(i) === key ? { ...i, quantity: Math.min(i.stock ?? Infinity, quantity) } : i
          )
    );
  }

  function removeItem(key) {
    setItems((prev) => prev.filter((i) => keyOf(i) !== key));
  }

  function clearCart() {
    setItems([]);
    // Remove the saved copy immediately too. Without this, clearing the cart
    // on page load (e.g. the payment success page) could happen before the
    // saved cart is read back from the browser, which then restored it.
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      console.error("Could not clear saved cart:", e);
    }
  }

  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        subtotal,
        itemCount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within a CartProvider");
  return ctx;
}
