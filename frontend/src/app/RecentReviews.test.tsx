// @vitest-environment jsdom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { RecentReviews } from "./RecentReviews";

const { listBooks } = vi.hoisted(() => ({ listBooks: vi.fn() }));
vi.mock("@/lib/api", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/api")>(),
  reviewApi: { listBooks },
}));

const summary = (id: number, excerpt: string | null) => ({
  book: { id, title: `책 ${id}`, author: null, coverImageUrl: null },
  reviewCount: 2, averageRating: 4,
  latestReviewId: excerpt === null ? null : id * 10, latestExcerpt: excerpt,
});

it("스포일러만 있어 발췌문이 없는 책은 빼고 최근 3개를 보여 준다", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  listBooks.mockResolvedValue({
    items: [summary(1, "첫 문장"), summary(2, null), summary(3, "셋째"), summary(4, "넷째"), summary(5, "다섯째")],
    page: 1, size: 6, totalElements: 5, totalPages: 1,
  });
  const container = document.createElement("div");
  const root = createRoot(container);
  try {
    await act(async () => root.render(<RecentReviews />));
    expect(String(listBooks.mock.calls[0][0])).toBe("sort=latest&size=6");
    expect(container.querySelector("blockquote")!.textContent).toBe("“첫 문장”");
    const links = [...container.querySelectorAll("a")].map((a) => a.getAttribute("href"));
    expect(links).toEqual(["/reviews/10", "/reviews/30", "/reviews/40"]);
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
