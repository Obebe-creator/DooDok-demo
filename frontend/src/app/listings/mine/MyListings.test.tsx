// @vitest-environment jsdom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { MyListings } from "./MyListings";

const { listMine } = vi.hoisted(() => ({ listMine: vi.fn() }));
vi.mock("@/lib/api", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/api")>(),
  listingApi: { listMine },
}));
vi.mock("@/lib/auth/AuthProvider", () => ({ useAuth: () => ({ state: { status: "authenticated" } }) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));

const item = (id: number, status: string) => ({
  id, title: `판매글 ${id}`, price: 5000, conditionGrade: "A", status, tradeMethod: "DIRECT", shippingFee: null,
  thumbnailUrl: null, book: { id: 1, title: "데미안", author: "헤르만 헤세" }, createdAt: "2026-12-25T00:00:00Z",
});

it("숨김·판매 완료 글도 상태와 함께 보여 주고, 더 보기로 다음 쪽을 붙인다", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  listMine
    .mockResolvedValueOnce({ items: [item(3, "HIDDEN"), item(2, "SOLD")], nextCursor: "2", hasNext: true })
    .mockResolvedValueOnce({ items: [item(1, "ON_SALE")], nextCursor: null, hasNext: false });
  const container = document.createElement("div");
  const root = createRoot(container);
  try {
    await act(async () => root.render(<MyListings />));
    expect(container.textContent).toContain("숨김");
    expect(container.textContent).toContain("판매 완료");
    expect(container.querySelector('a[href="/listings/3"]')).not.toBeNull();

    const moreButton = [...container.querySelectorAll("button")].find((b) => b.textContent === "더 보기")!;
    await act(async () => moreButton.click());
    expect(listMine).toHaveBeenLastCalledWith("2");
    expect(container.querySelectorAll("li")).toHaveLength(3);
    expect(container.textContent).not.toContain("더 보기");
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
