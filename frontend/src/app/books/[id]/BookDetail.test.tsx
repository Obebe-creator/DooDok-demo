// @vitest-environment jsdom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api";
import { BookDetail } from "./BookDetail";

const { get, stats, listByBook } = vi.hoisted(() => ({ get: vi.fn(), stats: vi.fn(), listByBook: vi.fn() }));
vi.mock("@/lib/api", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/api")>(),
  bookApi: { get, stats },
  reviewApi: { listByBook },
}));
vi.mock("@/lib/auth/AuthProvider", () => ({ useAuth: () => ({ state: { status: "anonymous" } }) }));

it("통계만 실패하면 책 정보와 매물 링크는 그대로 보여 준다", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  get.mockResolvedValue({ id: 7, isbn13: "9788937460449", title: "데미안", author: "헤르만 헤세" });
  stats.mockRejectedValue(new ApiError(404, "NOT_FOUND", "없음"));
  listByBook.mockResolvedValue({ items: [], nextCursor: null });
  const container = document.createElement("div");
  const root = createRoot(container);
  try {
    await act(async () => root.render(<BookDetail id={7} />));
    expect(container.querySelector("h1")!.textContent).toBe("데미안");
    expect(container.querySelector('a[href="/listings?bookId=7&sort=price_asc"]')!.textContent).toBe("매물 보기");
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
