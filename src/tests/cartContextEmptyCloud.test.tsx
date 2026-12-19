// @vitest-environment jsdom
import React, { act } from "react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { createRoot, Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const mockApiGet = vi.fn();
const mockApiPost = vi.fn();
const mockCurrentUser = { uid: "user_bug01_test" };

vi.mock("../context/AuthContext", () => ({
  useAuth: () => ({ currentUser: mockCurrentUser }),
}));

vi.mock("../lib/api", () => ({
  apiGet: (...args: unknown[]) => mockApiGet(...args),
  apiPost: (...args: unknown[]) => mockApiPost(...args),
}));

vi.mock("../utils/clientReadCache", () => ({
  fetchWithClientCache: (_key: string, fetcher: () => Promise<unknown>) => fetcher(),
  invalidateClientReadCache: vi.fn(),
}));

import { CartProvider, useCart } from "../context/CartContext";

interface CartProbeSnapshot {
  cartCount: number;
  wishlistCount: number;
}

function CartProbe({ onUpdate }: { onUpdate: (snap: CartProbeSnapshot) => void }) {
  const { cart, wishlist } = useCart();
  React.useEffect(() => {
    onUpdate({ cartCount: cart.length, wishlistCount: wishlist.length });
  }, [cart, wishlist, onUpdate]);
  return (
    <div>
      <span data-testid="cart-count">{cart.length}</span>
      <span data-testid="wishlist-count">{wishlist.length}</span>
    </div>
  );
}

describe("BUG-01 — CartContext cloud empty array vs network error fallback", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    localStorage.clear();
  });

  const mountProvider = async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    let latest: CartProbeSnapshot = { cartCount: -1, wishlistCount: -1 };
    await act(async () => {
      root.render(
        <QueryClientProvider client={queryClient}>
          <CartProvider>
            <CartProbe onUpdate={(snap) => { latest = snap; }} />
          </CartProvider>
        </QueryClientProvider>
      );
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 25));
    });
    return { latest, queryClient };
  };

  it("ne ressuscite pas localStorage quand le cloud renvoie légitimement items: [] et purge le cache périmé", async () => {
    const uid = mockCurrentUser.uid;
    localStorage.setItem(
      `olma_cart_${uid}`,
      JSON.stringify([{ id: "stale_prod_1", name: "Ancien produit", price: 1500, quantity: 1 }])
    );
    localStorage.setItem(`olma_wishlist_${uid}`, JSON.stringify(["stale_wish_1"]));

    mockApiGet.mockImplementation(async (url: string) => {
      if (url === "/api/v1/auth/cart") return { items: [] };
      if (url === "/api/v1/auth/wishlist") return { items: [] };
      return {};
    });

    const { latest, queryClient } = await mountProvider();
    expect(latest.cartCount).toBe(0);
    expect(latest.wishlistCount).toBe(0);
    expect(localStorage.getItem(`olma_cart_${uid}`)).toBe("[]");
    expect(localStorage.getItem(`olma_wishlist_${uid}`)).toBe("[]");
    queryClient.clear();
  });

  it("bascule sur localStorage uniquement en cas d'erreur réseau/API", async () => {
    const uid = mockCurrentUser.uid;
    localStorage.setItem(
      `olma_cart_${uid}`,
      JSON.stringify([{ id: "offline_prod_1", name: "Produit hors ligne", price: 2500, quantity: 2 }])
    );
    localStorage.setItem(`olma_wishlist_${uid}`, JSON.stringify(["offline_wish_1"]));

    mockApiGet.mockRejectedValue(new Error("Network error"));
    mockApiPost.mockResolvedValue({ products: [] });

    const { latest, queryClient } = await mountProvider();
    expect(latest.cartCount).toBe(1);
    expect(latest.wishlistCount).toBe(1);
    queryClient.clear();
  });
});
