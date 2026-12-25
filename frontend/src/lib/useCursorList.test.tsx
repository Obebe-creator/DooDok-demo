// @vitest-environment jsdom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { useCursorList, type CursorPage } from "./useCursorList";

type Result = ReturnType<typeof useCursorList<string>>;

it("더 보기를 기다리는 사이 key가 바뀌면 늦게 온 결과를 버린다", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  let resolveMore!: (page: CursorPage<string>) => void;
  const fetchPage = vi.fn((key: string, cursor?: string) =>
    cursor ? new Promise<CursorPage<string>>((resolve) => (resolveMore = resolve))
      : Promise.resolve({ items: [`${key}-1`], nextCursor: "c1", hasNext: true }),
  );
  let result!: Result;
  function Probe({ listKey }: { listKey: string }) {
    result = useCursorList((cursor) => fetchPage(listKey, cursor), listKey);
    return null;
  }
  const root = createRoot(document.createElement("div"));
  try {
    await act(async () => root.render(<Probe listKey="a" />));
    expect(result.load).toEqual({ status: "ready", page: { items: ["a-1"], nextCursor: "c1", hasNext: true } });

    let pendingMore!: Promise<void>;
    act(() => {
      pendingMore = result.loadMore();
    });
    expect(result.more.pending).toBe(true);

    await act(async () => root.render(<Probe listKey="b" />));
    await act(async () => {
      resolveMore({ items: ["a-2"], nextCursor: null, hasNext: false });
      await pendingMore;
    });
    expect(result.load).toEqual({ status: "ready", page: { items: ["b-1"], nextCursor: "c1", hasNext: true } });
    expect(result.more).toEqual({ pending: false, error: null });
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
