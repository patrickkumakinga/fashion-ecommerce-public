"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type CartItem = {
  cartKey: string;
  id: number;
  name: string;
  slug: string;
  price: number;
  currency: string;
  imageUrl: string | null;
  quantity: number;
  stock: number;
  variantId: number | null;
  variantSize: string | null;
  variantColor: string | null;
};

type CartItemInput = Omit<CartItem, "quantity" | "cartKey">;

type CartContextType = {
  items: CartItem[];
  addItem: (item: CartItemInput) => boolean;
  updateQuantity: (cartKey: string, quantity: number) => void;
  removeItem: (cartKey: string) => void;
  clearCart: () => void;
  totalItems: number;
  totalPrice: number;
};

const CartContext = createContext<CartContextType | undefined>(undefined);

function makeCartKey(id: number, variantId: number | null) {
  return `${id}:${variantId ?? "simple"}`;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem("fashion-store-cart");

      if (savedCart) {
        const parsed = JSON.parse(savedCart);

        if (Array.isArray(parsed)) {
          const normalized: CartItem[] = parsed.map((item) => {
            const variantId =
              typeof item.variantId === "number" ? item.variantId : null;

            return {
              ...item,
              cartKey: makeCartKey(item.id, variantId),
              variantId,
              variantSize: item.variantSize ?? null,
              variantColor: item.variantColor ?? null,
              stock: Number.isInteger(item.stock)
                ? item.stock
                : 99,
            };
          });

          setItems(normalized);
        }
      }
    } catch {
      localStorage.removeItem("fashion-store-cart");
    } finally {
      setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem("fashion-store-cart", JSON.stringify(items));
    }
  }, [items, isLoaded]);

  const addItem = (item: CartItemInput): boolean => {
    const cartKey = makeCartKey(item.id, item.variantId);

    const existing = items.find((p) => p.cartKey === cartKey);

    if (existing && existing.quantity >= item.stock) {
      return false;
    }

    setItems((currentItems) => {
      const current = currentItems.find((p) => p.cartKey === cartKey);

      if (current) {
        if (current.quantity >= item.stock) return currentItems;

        return currentItems.map((p) =>
          p.cartKey === cartKey
            ? {
                ...p,
                stock: item.stock,
                quantity: Math.min(p.quantity + 1, item.stock),
              }
            : p
        );
      }

      return [
        ...currentItems,
        {
          ...item,
          cartKey,
          quantity: 1,
        },
      ];
    });

    return true;
  };

  const updateQuantity = (cartKey: string, quantity: number) => {
    if (quantity < 1) return;

    setItems((currentItems) =>
      currentItems.map((item) =>
        item.cartKey === cartKey
          ? {
              ...item,
              quantity: Math.min(quantity, item.stock),
            }
          : item
      )
    );
  };

  const removeItem = (cartKey: string) => {
    setItems((currentItems) =>
      currentItems.filter((item) => item.cartKey !== cartKey)
    );
  };

  const clearCart = () => setItems([]);

  const totalItems = items.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const totalPrice = items.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        totalItems,
        totalPrice,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart doit être utilisé dans CartProvider");
  }

  return context;
}