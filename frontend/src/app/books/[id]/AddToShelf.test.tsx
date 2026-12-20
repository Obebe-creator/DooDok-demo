// @vitest-environment jsdom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api";
import { AddToShelf } from "./AddToShelf";

const { add, auth } = vi.hoisted(() => ({ add: vi.fn(), auth: { status: "authenticated" } }));
vi.mock("@/lib/api", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/api")>(),
  bookshelfApi: { add },
}));
vi.mock("@/lib/auth/AuthProvider", () => ({ useAuth: () => ({ state: auth }) }));

it.each([
  ["담기 성공", () => add.mockResolvedValue({}), "읽고 싶은 책에 담았어요."],
  ["이미 담긴 책", () => add.mockRejectedValue(new ApiError(409, "BOOKSHELF_ITEM_EXISTS", "이미 담긴 책입니다.")), "이미 서재에 있는 책이에요."],
])("%s이면 결과 문구와 내 서재 링크를 보여 준다", async (_, arrange, message) => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  arrange();
  const container = document.createElement("div");
  const root = createRoot(container);
  try {
    await act(async () => root.render(<AddToShelf bookId={7} />));
    await act(async () => container.querySelector("button")!.click());
    expect(add).toHaveBeenCalledWith({ bookId: 7, status: "WANT_TO_READ" });
    expect(container.textContent).toContain(message);
    expect(container.querySelector('a[href="/library"]')).not.toBeNull();
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
