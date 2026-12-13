"use client";

import { useState } from "react";
import { SearchIcon } from "@/components/icons";
import { Cover } from "@/components/listing/Cover";
import { won } from "@/components/listing/price";
import { Button, ErrorNotice, inputClass } from "@/components/ui";
import { bookApi, type BookResponse, type BookSearchItem } from "@/lib/api";
import { cn } from "@/lib/cn";

type Search = { query: string; items: BookSearchItem[]; page: number; hasNext: boolean };

type BookPickerProps = {
  inputId: string;
  book: BookResponse | null;
  onChange: (book: BookResponse | null) => void;
  invalid: boolean;
  describedBy?: string;
};

/** 책 검색 → 고르면 POST /api/books로 등록해 bookId를 얻고, 선택한 책 카드로 바뀐다. */
export function BookPicker({ inputId, book, onChange, invalid, describedBy }: BookPickerProps) {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState<Search | null>(null);
  const [pending, setPending] = useState<"search" | string | null>(null);
  const [error, setError] = useState<unknown>(null);

  async function run(nextQuery: string, page: number) {
    if (!nextQuery || pending) return;
    setPending("search");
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
      setPending(null);
    }
  }

  async function select(item: BookSearchItem) {
    if (pending) return;
    setPending(item.isbn13);
    setError(null);
    try {
      onChange(await bookApi.register(item.isbn13));
      setSearch(null);
      setQuery("");
    } catch (cause) {
      setError(cause);
    } finally {
      setPending(null);
    }
  }

  if (book) {
    const meta = [book.author, book.publisher, book.publishedDate?.slice(0, 4)].filter(Boolean).join(" · ");
    return (
      <div className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-4">
        <Cover title={book.title} imageUrl={book.coverImageUrl} className="aspect-[2/3] w-15 shrink-0 p-1.5 text-[9px]" />
        <div className="grid min-w-0 flex-1 gap-0.5">
          <p className="truncate text-lg font-medium">{book.title}</p>
          {meta && <p className="truncate text-sm text-muted">{meta}</p>}
          {book.listPrice !== null && <p className="text-sm text-muted">정가 {won(book.listPrice)}</p>}
        </div>
        <button
          type="button"
          onClick={() => onChange(null)}
          id={inputId}
          aria-describedby={describedBy}
          className="shrink-0 text-sm font-medium text-accent-strong underline underline-offset-4 hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-strong"
        >
          <span className="md:hidden">변경</span>
          <span className="hidden md:inline">다른 책 선택</span>
        </button>
      </div>
    );
  }

  return (
    <div className="grid gap-3">
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <SearchIcon className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" />
          <input
            id={inputId}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            // 바깥 폼(판매글·독후감)이 제출되지 않게 Enter는 검색으로 쓴다. (form은 중첩할 수 없다)
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                event.preventDefault();
                void run(query.trim(), 1);
              }
            }}
            maxLength={100}
            placeholder="책 제목, 저자, ISBN으로 검색"
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            className={cn(inputClass, "pl-11")}
          />
        </div>
        <Button variant="outline" size="lg" className="rounded-xl" onClick={() => void run(query.trim(), 1)} disabled={!query.trim() || pending !== null}>
          {pending === "search" && !search ? "찾는 중…" : "검색"}
        </Button>
      </div>

      <ErrorNotice error={error} />

      {search && (
        <div className="grid gap-2 rounded-2xl border border-line bg-surface p-2">
          {search.items.length === 0 ? (
            <p className="px-3 py-4 text-sm text-muted">‘{search.query}’에 맞는 책이 없어요. 다른 검색어로 찾아보세요.</p>
          ) : (
            <ul className="grid max-h-96 gap-1 overflow-y-auto" aria-label="검색 결과">
              {search.items.map((item) => (
                <li key={item.isbn13}>
                  <button
                    type="button"
                    onClick={() => void select(item)}
                    disabled={pending !== null}
                    className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-cream-soft focus-visible:outline-2 focus-visible:outline-accent-strong disabled:opacity-60"
                  >
                    <Cover title={item.title} imageUrl={item.coverImageUrl} className="aspect-[2/3] w-10 shrink-0 p-1 text-[7px]" />
                    <span className="grid min-w-0 flex-1">
                      <span className="truncate font-medium">{item.title}</span>
                      <span className="truncate text-sm text-muted">
                        {[item.author, item.publisher, item.listPrice !== null && `정가 ${won(item.listPrice)}`].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                    {pending === item.isbn13 && <span className="shrink-0 text-sm text-muted">고르는 중…</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {search.hasNext && (
            <Button variant="ghost" size="sm" onClick={() => void run(search.query, search.page + 1)} disabled={pending !== null}>
              {pending === "search" ? "불러오는 중…" : "더 보기"}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
