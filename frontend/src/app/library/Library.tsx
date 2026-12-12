"use client";

import { useCallback, useEffect, useState } from "react";
import { PlusIcon } from "@/components/icons";
import { Button, Container, ErrorNotice } from "@/components/ui";
import { bookshelfApi, type BookshelfCounts, type BookshelfItem, type BookshelfStatus } from "@/lib/api";
import { cn } from "@/lib/cn";
import { AddBookDialog } from "./AddBookDialog";
import { BookshelfCard } from "./BookshelfCard";
import { shelves } from "./shelves";

type Shelf = { items: BookshelfItem[]; nextCursor: string | null; hasNext: boolean };
type Load = { status: "loading" } | { status: "ready"; shelf: Shelf } | { status: "error"; error: unknown };

/** 내 서재: 칸(읽고 싶은 책·읽은 책) 탭, 칸별 목록, 책 담기 팝업 */
export function Library() {
  const [tab, setTab] = useState<BookshelfStatus>("WANT_TO_READ");
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [counts, setCounts] = useState<BookshelfCounts | null>(null);
  const [version, setVersion] = useState(0);
  const [more, setMore] = useState<{ pending: boolean; error: unknown }>({ pending: false, error: null });
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    let current = true;
    setLoad({ status: "loading" });
    setMore({ pending: false, error: null });
    bookshelfApi.list(tab).then(
      (page) => current && setLoad({ status: "ready", shelf: page }),
      (error) => current && setLoad({ status: "error", error }),
    );
    // 권수는 실패해도 목록은 보여 준다.
    bookshelfApi.counts().then((next) => current && setCounts(next), () => {});
    return () => {
      current = false;
    };
  }, [tab, version]);

  const reload = useCallback(() => setVersion((n) => n + 1), []);

  async function loadMore(shelf: Shelf) {
    setMore({ pending: true, error: null });
    try {
      const page = await bookshelfApi.list(tab, shelf.nextCursor);
      // 기다리는 사이 탭을 바꿨거나 다시 불러왔으면 이 결과는 버린다.
      setLoad((previous) =>
        previous.status === "ready" && previous.shelf === shelf
          ? { status: "ready", shelf: { ...page, items: [...shelf.items, ...page.items] } }
          : previous,
      );
      setMore({ pending: false, error: null });
    } catch (error) {
      setMore({ pending: false, error });
    }
  }

  function replace(item: BookshelfItem) {
    setLoad((previous) =>
      previous.status === "ready"
        ? { status: "ready", shelf: { ...previous.shelf, items: previous.shelf.items.map((it) => (it.id === item.id ? item : it)) } }
        : previous,
    );
  }

  return (
    <Container className="grid gap-6 py-10 md:py-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
          <h1 className="text-[28px] font-bold md:text-[32px]">내 서재</h1>
          {counts && (
            <p className="text-[15px] text-muted">
              읽고 싶은 책 <b className="text-foreground">{counts.wantToRead}</b> · 읽은 책 <b className="text-foreground">{counts.read}</b>
            </p>
          )}
        </div>
        <Button variant="outline" aria-haspopup="dialog" onClick={() => setAdding(true)} className="border-brand font-bold text-brand">
          <PlusIcon className="size-4" strokeWidth={2.2} />
          책 담기
        </Button>
      </div>

      <div role="tablist" aria-label="서재 칸" className="flex gap-7 border-b border-line">
        {shelves.map(({ status, label }) => (
          <button
            key={status}
            type="button"
            role="tab"
            id={`tab-${status}`}
            aria-selected={tab === status}
            aria-controls="shelf-panel"
            onClick={() => setTab(status)}
            className={cn(
              "-mb-px h-12 border-b-2 px-0.5 text-base font-bold focus-visible:outline-2 focus-visible:outline-accent-strong",
              tab === status ? "border-accent text-foreground" : "border-transparent text-muted hover:text-foreground",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <section id="shelf-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="grid gap-8">
        {load.status === "loading" && <p role="status" className="text-sm text-muted">서재를 불러오는 중입니다.</p>}
        {load.status === "error" && (
          <div className="grid max-w-md gap-3">
            <ErrorNotice error={load.error} />
            <Button variant="outline" onClick={reload}>다시 불러오기</Button>
          </div>
        )}
        {load.status === "ready" && load.shelf.items.length === 0 && (
          <div className="grid justify-items-start gap-3 py-10">
            <p className="text-lg font-bold">{tab === "WANT_TO_READ" ? "아직 읽고 싶은 책이 없어요" : "아직 읽은 책이 없어요"}</p>
            <p className="text-[15px] text-muted">
              {tab === "WANT_TO_READ" ? "책을 담아 두면 매물이 올라올 때 알려 드려요." : "다 읽은 책을 담아 기록해 보세요."}
            </p>
            <Button onClick={() => setAdding(true)}>책 담기</Button>
          </div>
        )}
        {load.status === "ready" && load.shelf.items.length > 0 && (
          <>
            <ul className="grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {load.shelf.items.map((item) => (
                <li key={item.id}>
                  <BookshelfCard item={item} onChange={replace} />
                </li>
              ))}
            </ul>
            <ErrorNotice error={more.error} />
            {load.shelf.hasNext && (
              <Button variant="outline" className="justify-self-center" disabled={more.pending} onClick={() => void loadMore(load.shelf)}>
                {more.pending ? "불러오는 중…" : "더 보기"}
              </Button>
            )}
          </>
        )}
      </section>

      <AddBookDialog
        open={adding}
        initialStatus={tab}
        onClose={(changed) => {
          setAdding(false);
          if (changed) reload();
        }}
      />
    </Container>
  );
}
