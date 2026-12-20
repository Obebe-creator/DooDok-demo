// @vitest-environment jsdom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { BookPicker } from "./BookPicker";

const { search, register } = vi.hoisted(() => ({ search: vi.fn(), register: vi.fn() }));
vi.mock("@/lib/api", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/api")>(),
  bookApi: { search, register },
}));

it("검색 결과를 눌러도 바로 등록하지 않고, 확인 카드에서 '맞아요'를 눌러야 등록한다", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const item = { isbn13: "9788937460449", title: "데미안", author: "헤르만 헤세", publisher: "민음사", coverImageUrl: null, listPrice: 9000, publishedDate: "2000-12-20" };
  search.mockResolvedValue({ items: [item], page: 1, hasNext: false });
  register.mockResolvedValue({ id: 7 });
  const onChange = vi.fn();
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  const button = (text: string) => [...container.querySelectorAll("button")].find((b) => b.textContent?.includes(text))!;
  try {
    await act(async () => root.render(<BookPicker inputId="book" book={null} onChange={onChange} invalid={false} />));
    const input = container.querySelector("input")!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, "데미안");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await act(async () => button("검색").click());

    await act(async () => button("데미안").click());
    expect(register).not.toHaveBeenCalled();
    expect(container.textContent).toContain("9788937460449");
    expect(container.textContent).toContain("2000.12 출간");
    expect(document.activeElement?.textContent).toBe("이 책이 맞나요?");

    await act(async () => button("다시 고르기").click());
    expect(container.textContent).not.toContain("이 책이 맞나요?");
    expect(document.activeElement).toBe(input);

    await act(async () => button("데미안").click());
    await act(async () => button("이 책이 맞아요").click());
    expect(register).toHaveBeenCalledWith("9788937460449");
    expect(onChange).toHaveBeenCalledWith({ id: 7 });
  } finally {
    await act(async () => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
  }
});
