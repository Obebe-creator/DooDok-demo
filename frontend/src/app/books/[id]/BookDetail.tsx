"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Cover } from "@/components/listing/Cover";
import { won } from "@/components/listing/price";
import { Stars } from "@/components/review/Stars";
import { Button, buttonClass, Container, ErrorNotice } from "@/components/ui";
import { ApiError, bookApi, reviewApi, type BookResponse, type BookStats, type Review, type ReviewPage } from "@/lib/api";
import { dateLabel } from "../../reviews/reviewValues";
import { AddToShelf } from "./AddToShelf";

type Load = { status: "loading" } | { status: "ready"; book: BookResponse; stats: BookStats | null; reviews: ReviewPage } | { status: "error"; error: unknown };

/** 책 상세: 책 정보·통계(별점, 매물), 서재에 담기, 이 책의 공개 독후감(최신순, 더 보기) */
export function BookDetail({ id }: { id: number }) {
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [more, setMore] = useState<{ pending: boolean; error: unknown }>({ pending: false, error: null });

  useEffect(() => {
    let current = true;
    setLoad({ status: "loading" });
    // 통계는 보조 정보라 실패해도 책 정보·독후감은 보여 준다.
    Promise.all([bookApi.get(id), bookApi.stats(id).catch(() => null), reviewApi.listByBook(id)]).then(
      ([book, stats, reviews]) => current && setLoad({ status: "ready", book, stats, reviews }),
      (error) => current && setLoad({ status: "error", error }),
    );
    return () => {
      current = false;
    };
  }, [id, attempt]);

  if (load.status === "loading") {
    return <Container className="py-16"><p role="status" className="text-sm text-muted">책을 불러오는 중입니다.</p></Container>;
  }
  if (load.status === "error") {
    const missing = load.error instanceof ApiError && load.error.status === 404;
    return (
      <Container className="grid max-w-md gap-4 py-16">
        {missing ? <h1 className="text-2xl font-bold">책을 찾을 수 없어요</h1> : <ErrorNotice error={load.error} />}
        {!missing && <Button size="lg" onClick={() => setAttempt((n) => n + 1)}>다시 불러오기</Button>}
        <Link href="/reviews" className={buttonClass({ variant: "outline", size: "lg" })}>독후감 둘러보기</Link>
      </Container>
    );
  }

  const { book, stats, reviews } = load;

  async function loadMore() {
    setMore({ pending: true, error: null });
    try {
      const next = await reviewApi.listByBook(id, reviews.nextCursor!);
      setLoad((previous) =>
        previous.status === "ready" && previous.reviews === reviews
          ? { ...previous, reviews: { ...next, items: [...reviews.items, ...next.items] } }
          : previous,
      );
      setMore({ pending: false, error: null });
    } catch (error) {
      setMore({ pending: false, error });
    }
  }

  return (
    <Container className="grid max-w-[880px] gap-8 py-10 md:py-12">
      <section aria-label="책 정보" className="flex flex-wrap gap-7">
        <Cover title={book.title} author={book.author} imageUrl={book.coverImageUrl} className="aspect-[140/204] w-35 shrink-0 p-3.5 text-base" />
        <div className="grid min-w-60 flex-1 content-start gap-2.5">
          <h1 className="break-words text-[28px] font-bold md:text-[32px]">{book.title}</h1>
          <p className="text-[15px] text-muted">
            {[book.author, book.publisher, book.listPrice != null && `정가 ${won(book.listPrice)}`].filter(Boolean).join(" · ")}
          </p>
          {stats?.averageRating != null && (
            <p className="flex items-center gap-2 text-[15px]">
              <Stars rating={stats.averageRating} className="tracking-[2px]" />
              <b aria-hidden="true">{stats.averageRating.toFixed(1)}</b>
              <span className="text-muted">· 공개 독후감 {stats.reviewCount}편</span>
            </p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {stats === null ? (
              <Link href={`/listings?bookId=${book.id}&sort=price_asc`} className={buttonClass({ size: "lg" })}>매물 보기</Link>
            ) : stats.onSaleCount > 0 ? (
              <Link href={`/listings?bookId=${book.id}&sort=price_asc`} className={buttonClass({ size: "lg" })}>
                매물 {stats.onSaleCount}개{stats.lowestPrice !== null && ` · 최저 ${won(stats.lowestPrice)}`}
              </Link>
            ) : (
              <span className="flex h-11 items-center px-1 text-sm text-muted">아직 판매 중인 매물이 없어요</span>
            )}
            <AddToShelf bookId={book.id} />
          </div>
        </div>
      </section>

      <section aria-labelledby="book-reviews" className="grid gap-3.5">
        <h2 id="book-reviews" className="text-xl font-bold">
          독후감 {stats !== null && stats.reviewCount > 0 && <span className="text-[15px] font-normal text-muted">{stats.reviewCount}</span>}
        </h2>
        {reviews.items.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line px-6 py-12 text-center text-sm text-muted">아직 공개된 독후감이 없어요.</p>
        ) : (
          <ul className="grid gap-3">
            {reviews.items.map((review) => (
              <li key={review.id}>
                <ReviewItem review={review} />
              </li>
            ))}
          </ul>
        )}
        {reviews.hasNext && (
          <div className="grid justify-items-center gap-2">
            <Button variant="outline" disabled={more.pending} onClick={() => void loadMore()}>
              {more.pending ? "불러오는 중…" : "더 보기"}
            </Button>
            <ErrorNotice error={more.error} />
          </div>
        )}
      </section>
    </Container>
  );
}

function ReviewItem({ review }: { review: Review }) {
  const { writer } = review;
  return (
    <article className="grid gap-2.5 rounded-2xl border border-line bg-surface p-5">
      <p className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
        <span aria-hidden="true" className="grid size-7 place-items-center rounded-full bg-cream-soft text-xs font-bold text-brand">{writer.nickname.slice(0, 1)}</span>
        <b className="text-foreground">{writer.nickname}</b>
        <Stars rating={review.rating} className="tracking-[1px]" />
        <span>· {dateLabel(review.createdAt)}</span>
      </p>
      {review.content === null ? (
        <Link href={`/reviews/${review.id}`} className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-line px-4 py-3.5 text-sm text-muted hover:border-brand/40">
          스포일러가 담긴 글이에요 <b className="text-accent-strong">눌러서 보기 →</b>
        </Link>
      ) : (
        <Link href={`/reviews/${review.id}`} className="line-clamp-3 whitespace-pre-line text-[15px] leading-[1.7] hover:text-accent-strong">
          {review.content}
        </Link>
      )}
    </article>
  );
}
