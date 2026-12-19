"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useState, type FormEvent } from "react";
import { SearchIcon } from "@/components/icons";
import { Cover } from "@/components/listing/Cover";
import { Button, Container, ErrorNotice, inputClass } from "@/components/ui";
import { reviewApi, type ReviewBookPage, type ReviewBookSummary } from "@/lib/api";
import { cn } from "@/lib/cn";
import { chipClass } from "../listings/Browse";
import { pageNumbers, readBrowse, sorts, toParams, type BrowseQuery } from "./browse";
import { ReviewsHeader } from "./ReviewsHeader";

type Load = { status: "loading" } | { status: "ready"; page: ReviewBookPage } | { status: "error"; error: unknown };

const pageButtonClass =
  "grid size-10 place-items-center rounded-full text-[15px] font-bold text-muted hover:bg-cream-soft disabled:opacity-40 disabled:hover:bg-transparent aria-[current=page]:bg-cream-soft aria-[current=page]:text-brand focus-visible:outline-2 focus-visible:outline-accent-strong";

/** 독후감 둘러보기: 공개 독후감이 있는 책. 검색어·정렬·페이지는 주소창 쿼리에 둔다. */
export function ReviewHome() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const browse = readBrowse(searchParams);
  const key = toParams(browse).toString();
  const inputId = useId();
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    setLoad({ status: "loading" });
    reviewApi.listBooks(new URLSearchParams(key)).then(
      (page) => current && setLoad({ status: "ready", page }),
      (error) => current && setLoad({ status: "error", error }),
    );
    return () => {
      current = false;
    };
  }, [key, attempt]);

  /** 검색어·정렬이 바뀌면 1페이지부터. 페이지 이동은 뒤로 가기로 돌아올 수 있게 push */
  function go(next: Partial<BrowseQuery>) {
    const query = toParams({ ...browse, page: 1, ...next }).toString();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: next.page !== undefined });
  }

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    go({ query: String(new FormData(event.currentTarget).get("query")).trim() });
  }

  return (
    <Container className="grid max-w-[1120px] gap-7 py-10 md:py-12">
      <ReviewsHeader current="browse" />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <form role="search" onSubmit={search} className="relative min-w-70 max-w-120 flex-1">
          <label htmlFor={inputId} className="sr-only">책 검색</label>
          <SearchIcon className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" />
          <input
            id={inputId}
            name="query"
            type="search"
            key={browse.query}
            defaultValue={browse.query}
            maxLength={100}
            placeholder="책 제목이나 저자로 찾기"
            className={cn(inputClass, "pl-11")}
          />
        </form>
        <div role="group" aria-label="정렬" className="flex flex-wrap gap-1.5">
          {sorts.map(({ value, label }) => (
            <button key={value} type="button" aria-pressed={browse.sort === value} onClick={() => go({ sort: value })} className={chipClass}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {load.status === "loading" && <p role="status" className="py-10 text-center text-sm text-muted">책을 불러오는 중입니다.</p>}
      {load.status === "error" && (
        <div className="grid justify-items-center gap-3">
          <ErrorNotice error={load.error} />
          <Button variant="outline" onClick={() => setAttempt((n) => n + 1)}>다시 불러오기</Button>
        </div>
      )}
      {load.status === "ready" && (
        <>
          {load.page.items.length === 0 && load.page.totalElements > 0 ? (
            // 마지막 페이지를 넘긴 주소(예전 링크 등): 책은 있으니 1페이지로 안내한다.
            <div className="grid justify-items-center gap-3 rounded-2xl border border-dashed border-line px-6 py-14 text-center">
              <p className="font-bold">이 페이지에는 책이 없어요</p>
              <Button variant="outline" onClick={() => go({ page: 1 })}>첫 페이지로</Button>
            </div>
          ) : load.page.items.length === 0 ? (
            <div className="grid gap-1 rounded-2xl border border-dashed border-line px-6 py-14 text-center">
              <p className="font-bold">{browse.query ? `‘${browse.query}’에 맞는 책이 없어요` : "아직 공개된 독후감이 없어요"}</p>
              <p className="text-sm text-muted">
                읽은 책의 <Link href="/reviews/new" className="underline underline-offset-4 hover:text-accent-strong">첫 독후감</Link>을 남겨 보세요.
              </p>
            </div>
          ) : (
            <ul className="grid gap-4 md:grid-cols-2">
              {load.page.items.map((item) => (
                <li key={item.book.id}>
                  <BookCard item={item} />
                </li>
              ))}
            </ul>
          )}
          {load.page.totalPages > 1 && <Pagination current={browse.page} total={load.page.totalPages} onPick={(page) => go({ page })} />}
        </>
      )}
    </Container>
  );
}

function BookCard({ item }: { item: ReviewBookSummary }) {
  const { book } = item;
  return (
    <Link
      href={`/books/${book.id}`}
      className="flex h-full gap-4.5 rounded-2xl border border-line bg-surface p-5 hover:border-brand/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-strong"
    >
      <Cover title={book.title} imageUrl={book.coverImageUrl} className="aspect-[76/110] w-19 shrink-0 p-2 text-[11px]" />
      <div className="grid min-w-0 flex-1 content-start gap-1.5">
        <p className="truncate text-[17px] font-bold">{book.title}</p>
        {book.author && <p className="truncate text-[13px] text-muted">{book.author}</p>}
        <p className="flex items-center gap-1.5 text-[13px]">
          <span aria-hidden="true" className="text-accent">★</span>
          <span className="sr-only">평균 별점</span>
          <b>{item.averageRating.toFixed(1)}</b>
          <span className="text-muted">· 독후감 {item.reviewCount.toLocaleString()}편</span>
        </p>
        {item.latestExcerpt ? (
          <p className="mt-0.5 line-clamp-2 text-sm leading-relaxed">“{item.latestExcerpt}”</p>
        ) : (
          <p className="mt-0.5 text-sm text-muted">스포일러가 담긴 독후감만 있어요.</p>
        )}
      </div>
    </Link>
  );
}

function Pagination({ current, total, onPick }: { current: number; total: number; onPick: (page: number) => void }) {
  return (
    <nav aria-label="페이지" className="flex items-center justify-center gap-1">
      <button type="button" aria-label="이전 페이지" disabled={current <= 1} onClick={() => onPick(Math.min(current - 1, total))} className={pageButtonClass}>‹</button>
      {pageNumbers(current, total).map((n) => (
        <button key={n} type="button" aria-current={n === current ? "page" : undefined} onClick={() => onPick(n)} className={pageButtonClass}>
          {n}
        </button>
      ))}
      <button type="button" aria-label="다음 페이지" disabled={current >= total} onClick={() => onPick(current + 1)} className={pageButtonClass}>›</button>
    </nav>
  );
}
