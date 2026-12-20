"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { SearchIcon } from "@/components/icons";
import { ListingCard } from "@/components/listing/ListingCard";
import { won } from "@/components/listing/price";
import { Button, CONDITION_GRADES, conditionGrades, Container, ErrorNotice, Eyebrow, inputClass } from "@/components/ui";
import { bookApi, listingApi, type ListingPage, type ListingSummary } from "@/lib/api";
import { cn } from "@/lib/cn";
import { readFilters, sorts, toParams, tradeFilters, type Filters } from "./filters";

type Load = { status: "loading" } | { status: "ready"; page: ListingPage } | { status: "error"; error: unknown };

/** 필터·정렬 칩. 독후감 둘러보기도 쓴다. */
export const chipClass =
  "h-9 rounded-full border border-line px-3.5 text-sm text-foreground hover:bg-cream-soft aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-on-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-strong";

/** 둘러보기: 판매 중 매물 검색·필터·정렬. 조건은 주소창 쿼리에 둬서 뒤로 가기·공유·링크(/listings?query=...)가 된다. */
export function Browse() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = readFilters(searchParams);
  const key = toParams(filters).toString();
  const inputId = useId();
  const moreRequestId = useRef(0);
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [more, setMore] = useState<{ pending: boolean; error: unknown }>({ pending: false, error: null });
  const [bookTitle, setBookTitle] = useState<{ id: number; title: string } | null>(null);

  useEffect(() => {
    const id = filters.bookId;
    if (id === null) return;
    let current = true;
    // 제목을 못 불러와도 목록은 보이므로 실패는 "선택한 책"으로 둔다.
    bookApi.get(id).then((book) => current && setBookTitle({ id, title: book.title }), () => {});
    return () => {
      current = false;
    };
  }, [filters.bookId]);

  useEffect(() => {
    let current = true;
    setLoad({ status: "loading" });
    setMore({ pending: false, error: null });
    listingApi.search(new URLSearchParams(key)).then(
      (page) => current && setLoad({ status: "ready", page }),
      (error) => current && setLoad({ status: "error", error }),
    );
    return () => {
      current = false;
      moreRequestId.current += 1;
    };
  }, [key]);

  function apply(next: Partial<Filters>, mode: "push" | "replace" = "replace") {
    const query = toParams({ ...filters, ...next }).toString();
    router[mode](query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // 새 검색어는 책 한 권에 묶지 않는다.
    apply({ query: String(new FormData(event.currentTarget).get("query")).trim(), bookId: null }, "push");
  }

  async function loadMore(page: ListingPage) {
    const requestId = ++moreRequestId.current;
    setMore({ pending: true, error: null });
    try {
      const params = new URLSearchParams(key);
      params.set("cursor", page.nextCursor!);
      const next = await listingApi.search(params);
      if (requestId !== moreRequestId.current) return;
      setLoad((previous) =>
        previous.status === "ready" && previous.page === page
          ? { status: "ready", page: { ...next, items: [...page.items, ...next.items] } }
          : previous,
      );
      setMore({ pending: false, error: null });
    } catch (error) {
      if (requestId !== moreRequestId.current) return;
      setMore({ pending: false, error });
    }
  }

  return (
    <Container className="grid gap-6 py-10 md:py-12">
      <div className="grid gap-1">
        <Eyebrow>BROWSE</Eyebrow>
        <h1 className="text-[28px] font-bold md:text-[32px]">중고거래</h1>
      </div>

      <form role="search" onSubmit={search} className="flex gap-2">
        <label htmlFor={inputId} className="sr-only">매물 검색</label>
        <div className="relative min-w-0 flex-1">
          <SearchIcon className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" />
          <input
            id={inputId}
            name="query"
            type="search"
            key={filters.query}
            defaultValue={filters.query}
            maxLength={100}
            placeholder="책 제목, 저자, 판매글 제목으로 검색"
            className={cn(inputClass, "pl-11")}
          />
        </div>
        <Button type="submit" size="lg" className="rounded-xl">검색</Button>
      </form>

      {filters.bookId !== null && (
        <p className="flex flex-wrap items-center gap-2 text-sm">
          <span>
            <strong className="break-words">{bookTitle?.id === filters.bookId ? `『${bookTitle.title}』` : "선택한 책"}</strong>의 매물만 보고 있어요.
          </span>
          <button type="button" onClick={() => apply({ bookId: null }, "push")} className="font-bold text-accent-strong underline-offset-4 hover:underline">
            모든 매물 보기
          </button>
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="flex flex-wrap gap-x-6 gap-y-3">
          <div role="group" aria-label="책 상태" className="flex flex-wrap items-center gap-1.5">
            <span aria-hidden="true" className="mr-1 text-[13px] font-bold text-muted">책 상태</span>
            <button type="button" aria-pressed={filters.condition.length === 0} onClick={() => apply({ condition: [] })} className={chipClass}>
              전체
            </button>
            {CONDITION_GRADES.map((grade) => {
              const on = filters.condition.includes(grade);
              return (
                <button
                  key={grade}
                  type="button"
                  aria-pressed={on}
                  title={conditionGrades[grade].description}
                  onClick={() => apply({ condition: on ? filters.condition.filter((g) => g !== grade) : [...filters.condition, grade] })}
                  className={chipClass}
                >
                  {conditionGrades[grade].label}
                </button>
              );
            })}
          </div>
          <div role="group" aria-label="거래 방법" className="flex flex-wrap items-center gap-1.5">
            <span aria-hidden="true" className="mr-1 text-[13px] font-bold text-muted">거래</span>
            {tradeFilters.map(({ value, label }) => (
              <button key={label} type="button" aria-pressed={filters.tradeMethod === value} onClick={() => apply({ tradeMethod: value })} className={chipClass}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <label className="flex items-center gap-2 text-[13px] font-bold text-muted">
          정렬
          <select
            value={filters.sort}
            onChange={(event) => apply({ sort: event.target.value as Filters["sort"] })}
            className="h-9 rounded-full border border-line bg-surface px-3 text-sm font-normal text-foreground focus-visible:outline-2 focus-visible:outline-accent-strong"
          >
            {sorts.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </div>

      {load.status === "loading" && <p role="status" className="py-10 text-center text-sm text-muted">매물을 불러오는 중입니다.</p>}
      {load.status === "error" && <ErrorNotice error={load.error} />}
      {load.status === "ready" && (load.page.items.length === 0 ? (
        <div className="grid gap-1 rounded-2xl border border-dashed border-line px-6 py-14 text-center">
          <p className="font-bold">조건에 맞는 매물이 없어요</p>
          <p className="text-sm text-muted">
            <Link href="/library" className="underline underline-offset-4 hover:text-accent-strong">내 서재</Link>에 읽고 싶은 책을 담아 두세요.
          </p>
        </div>
      ) : (
        <>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
            {load.page.items.map((item) => (
              <li key={item.id}>
                <Link href={`/listings/${item.id}`} className="block rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-strong">
                  <ListingCard
                    title={item.title}
                    book={{ title: item.book.title, author: item.book.author, coverImageUrl: item.thumbnailUrl, listPrice: null }}
                    grade={item.conditionGrade}
                    meta={tradeMeta(item)}
                    price={item.price}
                  />
                </Link>
              </li>
            ))}
          </ul>
          {load.page.hasNext && (
            <div className="grid justify-items-center gap-2">
              <Button variant="outline" disabled={more.pending} onClick={() => void loadMore(load.page)}>
                {more.pending ? "불러오는 중…" : "더 보기"}
              </Button>
              <ErrorNotice error={more.error} />
            </div>
          )}
        </>
      ))}
    </Container>
  );
}

/** 카드 등급 옆 문구: "직거래 · 택배 3,000원" */
function tradeMeta({ tradeMethod, shippingFee }: ListingSummary) {
  const parts = [];
  if (tradeMethod !== "DELIVERY") parts.push("직거래");
  if (tradeMethod !== "DIRECT") parts.push(shippingFee ? `택배 ${won(shippingFee)}` : "택배 배송비 포함");
  return parts.join(" · ");
}
