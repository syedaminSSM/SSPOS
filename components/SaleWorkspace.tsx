"use client";

import { useCallback, useMemo, useState } from "react";

import { products } from "../app/sale/data";
import type {
  CartItemType,
  CartOrderUnit,
  Product,
  ProductType,
} from "../app/sale/types";

import SaleHeader from "./SaleHeader";
import ProductSearch from "./ProductSearch";
import ProductGrid from "./ProductGrid";
import FloatingCartButton from "./FloatingCartButton";
import CartModal from "./CartModal";

type SaleWorkspaceProps = {
  userName: string;
};

export default function SaleWorkspace({
  userName,
}: SaleWorkspaceProps) {
  const [cart, setCart] = useState<CartItemType[]>([]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [cartOpen, setCartOpen] = useState(false);

  // Get product categories
  const categories = useMemo(() => {
    return ["All", ...new Set(products.map((product) => product.category))];
  }, []);

  // Filter products
  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return products.filter((product) => {
      const matchesCategory =
        selectedCategory === "All" ||
        product.category === selectedCategory;

      const matchesSearch =
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.hindiName?.toLowerCase().includes(query) ||
        product.brand.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query) ||
        product.packType.toLowerCase().includes(query) ||
        product.bulkPackType.toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [search, selectedCategory]);

  // Quantity lookup for product cards
  const quantities = useMemo(() => {
    return cart.reduce<Record<string, number>>((result, item) => {
      result[item.product.id] = item.quantity;
      return result;
    }, {});
  }, [cart]);

  // Cart totals
  const total = useMemo(() => {
    return cart.reduce(
      (sum, item) => sum + item.quantity * item.price,
      0
    );
  }, [cart]);

  const itemCount = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.quantity, 0);
  }, [cart]);

  // Add product
  const addToCart = useCallback((product: Product) => {
    setCart((currentCart) => {
      const existing = currentCart.find(
        (item) => item.product.id === product.id
      );

      if (existing) {
        return currentCart.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [
        ...currentCart,
        {
          product,
          quantity: 1,
          type: "retail",
          orderUnit: "pack",
          price: product.retailPrice,
        },
      ];
    });
  }, []);

  // Increase quantity
  const increaseQuantity = useCallback((product: Product) => {
    setCart((currentCart) =>
      currentCart.map((item) =>
        item.product.id === product.id
          ? { ...item, quantity: item.quantity + 1 }
          : item
      )
    );
  }, []);

  // Decrease quantity
  const decreaseQuantity = useCallback((product: Product) => {
    setCart((currentCart) =>
      currentCart
        .map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity - 1 }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  // Change quantity from cart modal
  const updateQuantity = useCallback(
    (productId: string, quantity: number) => {
      setCart((currentCart) => {
        if (quantity <= 0) {
          return currentCart.filter(
            (item) => item.product.id !== productId
          );
        }

        return currentCart.map((item) =>
          item.product.id === productId
            ? { ...item, quantity }
            : item
        );
      });
    },
    []
  );

  // Edit unit price
  const updatePrice = useCallback(
    (productId: string, price: number) => {
      setCart((currentCart) =>
        currentCart.map((item) =>
          item.product.id === productId
            ? { ...item, type: "custom", price }
            : item
        )
      );
    },
    []
  );

  // Change retail/wholesale price type
  const updateType = useCallback(
    (productId: string, type: ProductType) => {
      setCart((currentCart) =>
        currentCart.map((item) => {
          if (item.product.id !== productId) return item;

          if (type === "custom") return { ...item, type };

          const defaultPrice = {
            retail: item.product.retailPrice,
            wholesale: item.product.wholesalePrice,
            "delivery-wholesale": item.product.deliveryWholesalePrice,
          }[type];
          const multiplier =
            item.orderUnit === "bulk" ? item.product.bulkPackSize : 1;

          return {
            ...item,
            type,
            price: defaultPrice * multiplier,
          };
        })
      );
    },
    []
  );

  const updateOrderUnit = useCallback(
    (productId: string, orderUnit: CartOrderUnit) => {
      setCart((currentCart) =>
        currentCart.map((item) => {
          if (item.product.id !== productId || item.orderUnit === orderUnit) {
            return item;
          }

          const previousMultiplier =
            item.orderUnit === "bulk" ? item.product.bulkPackSize : 1;
          const nextMultiplier =
            orderUnit === "bulk" ? item.product.bulkPackSize : 1;

          return {
            ...item,
            orderUnit,
            price: (item.price / previousMultiplier) * nextMultiplier,
          };
        })
      );
    },
    []
  );

  // Remove product
  const removeItem = useCallback((productId: string) => {
    setCart((currentCart) =>
      currentCart.filter((item) => item.product.id !== productId)
    );
  }, []);

  // Clear entire cart
  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const minimizeCart = useCallback(() => {
    setCartOpen(false);
  }, []);

  const closeCart = useCallback(() => {
    setCartOpen(false);
  }, []);

  return (
    <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <SaleHeader userName={userName} />

      {/* Search and categories */}
      <section className="mb-6">
        <ProductSearch
          search={search}
          onSearchChange={setSearch}
          categories={categories}
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
        />
      </section>

      {/* Product catalog */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-white">
              Products
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              {filteredProducts.length} products available
            </p>
          </div>

          {itemCount > 0 && (
            <span className="text-xs text-slate-400">
              {itemCount} in cart
            </span>
          )}
        </div>

        <ProductGrid
          products={filteredProducts}
          quantities={quantities}
          onAdd={addToCart}
          onIncrease={increaseQuantity}
          onDecrease={decreaseQuantity}
        />
      </section>

      {/* Floating cart */}
      <FloatingCartButton
        itemCount={itemCount}
        total={total}
        onClick={() => setCartOpen(true)}
      />

      {/* Cart modal */}
      <CartModal
        open={cartOpen}
        items={cart}
        total={total}
        onMinimize={minimizeCart}
        onClose={closeCart}
        onQuantityChange={updateQuantity}
        onPriceChange={updatePrice}
        onTypeChange={updateType}
        onOrderUnitChange={updateOrderUnit}
        onRemove={removeItem}
        onClear={clearCart}
      />
    </main>
  );
}