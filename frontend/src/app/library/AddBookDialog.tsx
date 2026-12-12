"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CloseIcon, SearchIcon } from "@/components/icons";
import { Cover } from "@/components/listing/Cover";
import { Button, ErrorNotice, inputClass } from "@/components/ui";
import { ApiError, bookApi, bookshelfApi, type BookSearchItem, type BookshelfStatus } from "@/lib/api";
import { cn } from "@/lib/cn";
import { shelves } from "./shelves";

type Search = { query: string; items: BookSearchItem[]; page: number; hasNext: boolean };
/** isbn13별 담기 결과 */
type Added = Record<string, "pending" | "added" | "exists">;

type AddBookDialogProps = {
  open: boolean;
  /** 처음 고른 칸. 지금 보고 있는 탭 */
  initialStatus: BookshelfStatus;
  /** changed: 한 권이라도 담았으면 true */
  onClose: (changed: boolean) => void;
};

/**
 * 책 담기 팝업. 칸을 고르고, 책을 검색해 담는다. 담기는 POST /api/books로 도서를 등록한 뒤 서재에 넣는다.
 * 데스크톱은 가운데 다이얼로그, 모바일은 아래에서 올라오는 시트. (ConfirmDialog와 같은 네이티브 <dialog>)
 */
export function AddBookDialog({ open, initialStatus, onClose }: AddBookDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const inputId = useId();
  const [status, setStatus] = useState(initialStatus);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState<Search | null>(null);
  const [searching, setSearching] = useState(false);
  const [added, setAdded] = useState<Added>({});
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      // 열 때마다 새로 시작한다.
      setStatus(initialStatus);
      setQuery("");
      setSearch(null);
      setAdded({});
      setError(null);
      dialog.showModal();
    }
    if (!open && dialog.open) dialog.close();
  }, [open, initialStatus]);

  const changed = Object.values(added).includes("added");
  const close = () => onClose(changed);

  async function run(nextQuery: string, page: number) {
    if (!nextQuery || searching) return;
    setSearching(true);
    setError(null);
    try {
      const result = await bookApi.search(nextQuery, page);
      setSearch((previous) => ({
        query: nextQuery,
        items: page === 1 || !previous ? result.items : [...previous.items, ...result.items],
        page: result.page,
        hasNext: result.hasNext,
      }));
    } catch (cause) {
      setError(cause);
    } finally {
      setSearching(false);
    }
  }

  async function add(item: BookSearchItem) {
    if (added[item.isbn13]) return;
    setAdded((previous) => ({ ...previous, [item.isbn13]: "pending" }));
    setError(null);
    try {
      const book = await bookApi.register(item.isbn13);
      // 읽고 싶은 책은 입고 알림을 켠 채로 담는다. 서재에서 끌 수 있다.
      await bookshelfApi.add({ bookId: book.id, status, notifyOnListing: status === "WANT_TO_READ" });
      setAdded((previous) => ({ ...previous, [item.isbn13]: "added" }));
    } catch (cause) {
      if (cause instanceof ApiError && cause.code === "BOOKSHELF_ITEM_EXISTS") {
        setAdded((previous) => ({ ...previous, [item.isbn13]: "exists" }));
        return;
      }
      setAdded((previous) => {
        const next = { ...previous };
        delete next[item.isbn13];
        return next;
      });
      setError(cause);
    }
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => event.target === event.currentTarget && close()}
      className="mb-0 mt-auto max-h-[90svh] w-full max-w-none rounded-t-3xl bg-surface p-0 text-foreground shadow-card backdrop:bg-brand-deep/45 md:m-auto md:max-w-[480px] md:rounded-2xl"
    >
      {/* 여백은 안쪽 div에 둔다. dialog 자체에 두면 여백 클릭도 바깥 클릭(target === currentTarget)으로 잡혀 닫힌다. */}
      <div className="grid gap-5 p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] md:p-7">
        <div className="flex items-center justify-between gap-3">
          <h2 id={titleId} className="text-[22px] font-bold">책 담기</h2>
          <button
            type="button"
            aria-label="닫기"
            onClick={close}
            className="-m-2.5 grid size-11 place-items-center rounded-full text-muted hover:bg-cream-soft focus-visible:outline-2 focus-visible:outline-accent-strong"
          >
            <CloseIcon className="size-5" strokeWidth={2} />
          </button>
        </div>

        <div role="radiogroup" aria-label="담을 곳" className="grid grid-cols-2 gap-1 rounded-full bg-cream-soft p-1">
          {shelves.map((shelf) => (
            <button
              key={shelf.status}
              type="button"
              role="radio"
              aria-checked={status === shelf.status}
              onClick={() => setStatus(shelf.status)}
              className={cn(
                "h-10 rounded-full text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-strong",
                status === shelf.status ? "bg-brand text-on-brand" : "text-brand",
              )}
            >
              {shelf.label}
            </button>
          ))}
        </div>

        <form
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            void run(query.trim(), 1);
          }}
          className="grid gap-1.5"
        >
          <label htmlFor={inputId} className="text-[13px] font-bold">책 검색</label>
          <div className="flex gap-2">
            <div className="relative min-w-0 flex-1">
              <SearchIcon className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" />
              <input
                id={inputId}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                maxLength={100}
                placeholder="책 제목, 저자, ISBN"
                className={cn(inputClass, "pl-11")}
              />
            </div>
            <Button type="submit" variant="outline" size="lg" className="rounded-xl" disabled={!query.trim() || searching}>
              {searching && !search ? "찾는 중…" : "검색"}
            </Button>
          </div>
        </form>

        <ErrorNotice error={error} />

        {search && (
          <div className="grid gap-2">
            {search.items.length === 0 ? (
              <p className="py-3 text-sm text-muted">‘{search.query}’에 맞는 책이 없어요. 다른 검색어로 찾아보세요.</p>
            ) : (
              <ul aria-label="검색 결과" className="grid max-h-[40svh] overflow-y-auto">
                {search.items.map((item) => {
                  const state = added[item.isbn13];
                  return (
                    <li key={item.isbn13} className="flex items-center gap-3.5 border-t border-line py-3">
                      <Cover title={item.title} imageUrl={item.coverImageUrl} className="aspect-[2/3] w-10 shrink-0 p-1 text-[7px]" />
                      <span className="grid min-w-0 flex-1 gap-0.5">
                        <span className="truncate text-[15px] font-bold">{item.title}</span>
                        <span className="truncate text-[13px] text-muted">{[item.author, item.publisher].filter(Boolean).join(" · ")}</span>
                      </span>
                      <button
                        type="button"
                        aria-pressed={state === "added" || state === "exists"}
                        disabled={state !== undefined}
                        onClick={() => void add(item)}
                        className={cn(
                          "h-9 min-w-16 shrink-0 rounded-full border border-brand px-3.5 text-[13px] font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-strong",
                          state === "added" || state === "exists" ? "bg-brand text-on-brand" : "text-brand hover:bg-cream-soft",
                          state === "pending" && "opacity-60",
                        )}
                      >
                        {state === "pending" ? "담는 중…" : state === "added" ? "담음" : state === "exists" ? "이미 담김" : "담기"}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            {search.hasNext && (
              <Button variant="ghost" size="sm" onClick={() => void run(search.query, search.page + 1)} disabled={searching}>
                {searching ? "불러오는 중…" : "더 보기"}
              </Button>
            )}
          </div>
        )}

        <Button size="lg" onClick={close}>완료</Button>
      </div>
    </dialog>
  );
}
