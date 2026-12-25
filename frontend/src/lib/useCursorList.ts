"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type CursorPage<T> = { items: T[]; nextCursor: string | null; hasNext: boolean };
export type CursorListLoad<T> = { status: "loading" } | { status: "ready"; page: CursorPage<T> } | { status: "error"; error: unknown };
export type LoadMoreState = { pending: boolean; error: unknown };

/**
 * 커서 목록의 첫 쪽 불러오기, 다시 불러오기, 더 보기.
 * key가 바뀌거나 reload하면 처음부터 다시 부르고, 그 전에 시작한 요청의 결과는 버린다.
 * fetchPage는 렌더마다 새로 만들어도 된다. 다시 부르는 기준은 key뿐이다.
 */
export function useCursorList<T>(fetchPage: (cursor?: string) => Promise<CursorPage<T>>, key = "") {
  const [load, setLoad] = useState<CursorListLoad<T>>({ status: "loading" });
  const [more, setMore] = useState<LoadMoreState>({ pending: false, error: null });
  const [version, setVersion] = useState(0);
  const generation = useRef(0);
  const latestFetch = useRef(fetchPage);

  useEffect(() => {
    latestFetch.current = fetchPage;
  });

  useEffect(() => {
    const current = ++generation.current;
    setLoad({ status: "loading" });
    setMore({ pending: false, error: null });
    latestFetch.current().then(
      (page) => current === generation.current && setLoad({ status: "ready", page }),
      (error) => current === generation.current && setLoad({ status: "error", error }),
    );
    return () => {
      generation.current += 1;
    };
  }, [key, version]);

  const reload = useCallback(() => setVersion((n) => n + 1), []);

  async function loadMore() {
    if (load.status !== "ready") return;
    const { page } = load;
    const cursor = page.nextCursor;
    if (!cursor) return;
    const current = generation.current;
    setMore({ pending: true, error: null });
    try {
      const next = await latestFetch.current(cursor);
      if (current !== generation.current) return;
      setLoad({ status: "ready", page: { ...next, items: [...page.items, ...next.items] } });
      setMore({ pending: false, error: null });
    } catch (error) {
      if (current === generation.current) setMore({ pending: false, error });
    }
  }

  return { load, more, loadMore, reload };
}
