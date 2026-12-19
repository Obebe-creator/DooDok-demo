// @vitest-environment jsdom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { ReviewHome } from "./ReviewHome";

const listBooks = vi.hoisted(() => vi.fn());
const push = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/api")>(),
  reviewApi: { listBooks },
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  usePathname: () => "/reviews",
  useSearchParams: () => new URLSearchParams("page=5"),
}));

it("마지막 페이지를 넘기면 '독후감이 없다' 대신 첫 페이지로 안내한다", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  listBooks.mockResolvedValue({ items: [], page: 5, size: 20, totalElements: 3, totalPages: 1 });
  const container = document.createElement("div");
  const root = createRoot(container);
  try {
    await act(async () => root.render(<ReviewHome />));
    expect(container.textContent).toContain("이 페이지에는 책이 없어요");
    expect(container.textContent).not.toContain("아직 공개된 독후감이 없어요");
    await act(async () => [...container.querySelectorAll("button")].find((b) => b.textContent === "첫 페이지로")!.click());
    expect(push).toHaveBeenCalledWith("/reviews", { scroll: true });
  } finally {
    act(() => root.unmount());
    vi.unstubAllGlobals();
  }
});
