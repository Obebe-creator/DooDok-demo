"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Cover } from "@/components/listing/Cover";
import { reviewApi, type ReviewBookSummary } from "@/lib/api";

type Excerpt = ReviewBookSummary & { latestReviewId: number; latestExcerpt: string };

/**
 * 홈 "책장 너머의 한 문장": 최근 독후감이 달린 책의 발췌문(스포일러 제외) 3개. 첫 글을 크게 보여 준다.
 * 실패하거나 발췌문이 없으면 독후감 둘러보기로 안내만 한다.
 */
export function RecentReviews() {
  const [items, setItems] = useState<Excerpt[] | "loading" | "error">("loading");

  useEffect(() => {
    let current = true;
    reviewApi.listBooks(new URLSearchParams({ sort: "latest", size: "6" })).then(
      (page) => current && setItems(page.items.filter((item): item is Excerpt => item.latestExcerpt !== null && item.latestReviewId !== null).slice(0, 3)),
      () => current && setItems("error"),
    );
    return () => {
      current = false;
    };
  }, []);

  if (items === "loading") return <p role="status" className="text-sm text-cream/70">독후감을 불러오는 중입니다.</p>;
  if (items === "error" || items.length === 0) {
    return (
      <p className="text-sm text-cream/80">
        {items === "error" ? "독후감을 불러오지 못했어요." : "아직 공개된 독후감이 없어요."}{" "}
        <Link href="/reviews" className="underline underline-offset-4">독후감 둘러보기</Link>
      </p>
    );
  }

  const [featured, ...notes] = items;
  return (
    <div className="grid items-start gap-10 md:grid-cols-[1fr_22rem]">
      <figure className="grid gap-6">
        <blockquote className="text-2xl font-light leading-relaxed md:text-3xl">
          <Link href={`/reviews/${featured.latestReviewId}`} className="hover:underline hover:underline-offset-8">
            &ldquo;{featured.latestExcerpt}&rdquo;
          </Link>
        </blockquote>
        <figcaption className="flex items-center gap-3">
          {/* 작은 자리라 표지가 없으면 글자 없이 색 블록만 둔다. */}
          {featured.book.coverImageUrl ? (
            <Cover title={featured.book.title} imageUrl={featured.book.coverImageUrl} className="h-8 w-6" />
          ) : (
            <span className="h-8 w-6 rounded-xs bg-accent-strong" aria-hidden="true" />
          )}
          <span className="grid text-sm">
            <span className="font-bold">{featured.book.title}</span>
            <span className="text-xs text-cream/70">{meta(featured)}</span>
          </span>
        </figcaption>
      </figure>
      {notes.length > 0 && (
        <ul className="grid gap-4">
          {notes.map((note) => (
            <li key={note.latestReviewId}>
              <Link
                href={`/reviews/${note.latestReviewId}`}
                className="grid gap-2 rounded-xs border border-cream/25 bg-cream/5 p-5 hover:bg-cream/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"
              >
                <p className="text-sm leading-relaxed text-cream/90">{note.latestExcerpt}</p>
                <p className="text-xs text-cream/60">{note.book.title} · {meta(note)}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function meta({ book, reviewCount }: ReviewBookSummary) {
  return [book.author, `독후감 ${reviewCount}편`].filter(Boolean).join(" · ");
}
