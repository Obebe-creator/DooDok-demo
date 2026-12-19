"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RequireAuth } from "@/components/auth";
import { Cover } from "@/components/listing/Cover";
import { Stars } from "@/components/review/Stars";
import { Badge, Button, Container, ErrorNotice } from "@/components/ui";
import { reviewApi, type Review, type ReviewPage } from "@/lib/api";
import { ReviewsHeader } from "../ReviewsHeader";
import { today } from "../reviewValues";

type Load = { status: "loading" } | { status: "ready"; page: ReviewPage } | { status: "error"; error: unknown };

const containerClass = "grid max-w-[1120px] gap-7 py-10 md:py-12";

/** 내 독후감: 비공개 포함 최신순, 더 보기 */
export function MyReviews() {
  return (
    <RequireAuth top={<Container className={containerClass}><ReviewsHeader current="mine" /></Container>}>
      <MyReviewList />
    </RequireAuth>
  );
}

function MyReviewList() {
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [more, setMore] = useState<{ pending: boolean; error: unknown }>({ pending: false, error: null });

  useEffect(() => {
    let current = true;
    setLoad({ status: "loading" });
    reviewApi.listMine().then(
      (page) => current && setLoad({ status: "ready", page }),
      (error) => current && setLoad({ status: "error", error }),
    );
    return () => {
      current = false;
    };
  }, [attempt]);

  async function loadMore(page: ReviewPage) {
    setMore({ pending: true, error: null });
    try {
      const next = await reviewApi.listMine(page.nextCursor!);
      setLoad((previous) =>
        previous.status === "ready" && previous.page === page ? { status: "ready", page: { ...next, items: [...page.items, ...next.items] } } : previous,
      );
      setMore({ pending: false, error: null });
    } catch (error) {
      setMore({ pending: false, error });
    }
  }

  return (
    <Container className={containerClass}>
      <ReviewsHeader current="mine" />
      {load.status === "loading" && <p role="status" className="py-10 text-center text-sm text-muted">독후감을 불러오는 중입니다.</p>}
      {load.status === "error" && (
        <div className="grid justify-items-center gap-3">
          <ErrorNotice error={load.error} />
          <Button variant="outline" onClick={() => setAttempt((n) => n + 1)}>다시 불러오기</Button>
        </div>
      )}
      {load.status === "ready" && (load.page.items.length === 0 ? (
        <div className="grid gap-1 rounded-2xl border border-dashed border-line px-6 py-14 text-center">
          <p className="font-bold">아직 쓴 독후감이 없어요</p>
          <p className="text-sm text-muted">
            다 읽은 책의 <Link href="/reviews/new" className="underline underline-offset-4 hover:text-accent-strong">첫 독후감</Link>을 남겨 보세요.
          </p>
        </div>
      ) : (
        <>
          <ul className="grid gap-4 md:grid-cols-2">
            {load.page.items.map((review) => (
              <li key={review.id}>
                <MyReviewCard review={review} />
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

function MyReviewCard({ review }: { review: Review }) {
  const { book } = review;
  const date = review.readDate ? `${review.readDate.replaceAll("-", ".")} 읽음` : today(new Date(review.createdAt)).replaceAll("-", ".");
  return (
    <Link
      href={`/reviews/${review.id}`}
      className="flex h-full gap-5 rounded-2xl border border-line bg-surface p-5 hover:border-brand/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-strong"
    >
      <Cover title={book.title} imageUrl={book.coverImageUrl} className="aspect-[72/104] w-18 shrink-0 p-2 text-[11px]" />
      <div className="grid min-w-0 flex-1 content-start gap-1.5">
        <p className="flex min-w-0 flex-wrap items-baseline gap-x-2">
          <b className="truncate text-[17px]">{book.title}</b>
          {book.author && <span className="truncate text-[13px] text-muted">{book.author}</span>}
        </p>
        <Stars rating={review.rating} className="text-sm tracking-[2px]" />
        <p className="line-clamp-2 text-sm leading-relaxed">{review.content}</p>
        <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
          {date}
          {review.visibility === "PRIVATE" && <Badge tone="brand">비공개</Badge>}
          {review.hasSpoiler && <Badge>스포일러</Badge>}
        </p>
      </div>
    </Link>
  );
}
