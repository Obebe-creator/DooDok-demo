// @vitest-environment jsdom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { Browse } from "./Browse";

const search = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/api")>(),
  listingApi: { search },
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({}),
  usePathname: () => "/listings",
  useSearchParams: () => new URLSearchParams(location.search),
}));
vi.mock("@/components/listing/ListingCard", () => ({ ListingCard: () => null }));

it.each(["성공", "실패"])("이전 더 보기가 늦게 %s해도 새 검색의 로딩과 오류를 유지한다", async (oldResult) => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const container = document.createElement("div");
  const root = createRoot(container);
  const page = { items: [{ id: 1, book: {} }], hasNext: true, nextCursor: "next" };
  const old = Promise.withResolvers<typeof page>();
  const current = Promise.withResolvers<typeof page>();
  search.mockReset()
    .mockResolvedValueOnce(page).mockReturnValueOnce(old.promise)
    .mockResolvedValueOnce({ ...page }).mockReturnValueOnce(current.promise)
    .mockResolvedValueOnce({ items: [], hasNext: false });
  const button = () => container.querySelector<HTMLButtonElement>("ul + div button")!;
  try {
    for (const query of ["a", "b"]) {
      history.replaceState(null, "", "?query=" + query);
      await act(async () => root.render(<Browse />));
      await act(async () => button().click());
    }
    await act(async () => {
      if (oldResult === "성공") old.resolve(page);
      else old.reject(new Error());
    });
    expect(container.querySelector('[role="alert"]')).toBeNull();
    expect(button().disabled).toBe(true);
    await act(async () => current.reject(new Error()));
    expect(container.querySelector('[role="alert"]')).not.toBeNull();
    expect(button().disabled).toBe(false);
    await act(async () => button().click());
    expect(container.querySelector('[role="alert"]')).toBeNull();
    expect(button()).toBeNull();
  } finally {
    await act(async () => root.unmount());
    history.replaceState(null, "", "/");
    vi.unstubAllGlobals();
  }
});
