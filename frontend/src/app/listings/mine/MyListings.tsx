"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RequireAuth } from "@/components/auth";
import { ListingCard } from "@/components/listing/ListingCard";
import { Button, buttonClass, Container, ErrorNotice } from "@/components/ui";
import { listingApi, type ListingPage } from "@/lib/api";
import { statusLabels } from "../[id]/tradeInfo";

type Load = { status: "loading" } | { status: "ready"; page: ListingPage } | { status: "error"; error: unknown };

const containerClass = "grid gap-6 py-10 md:py-12";

function Header() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <h1 className="text-[28px] font-bold md:text-[32px]">내 판매글</h1>
      <Link href="/listings/new" className={buttonClass({ variant: "outline", className: "border-brand font-bold text-brand" })}>
        판매글 쓰기
      </Link>
    </div>
  );
}

/** 내 판매글: 숨김·예약·판매 완료 포함 최신순, 더 보기. 숨기기·삭제는 판매글 상세에서 한다. */
export function MyListings() {
  return (
    <RequireAuth top={<Container className={containerClass}><Header /></Container>}>
      <MyListingList />
    </RequireAuth>
  );
}

function MyListingList() {
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [more, setMore] = useState<{ pending: boolean; error: unknown }>({ pending: false, error: null });

  useEffect(() => {
    let current = true;
    setLoad({ status: "loading" });
    listingApi.listMine().then(
      (page) => current && setLoad({ status: "ready", page }),
      (error) => current && setLoad({ status: "error", error }),
    );
    return () => {
      current = false;
    };
  }, [attempt]);

  async function loadMore(page: ListingPage) {
    setMore({ pending: true, error: null });
    try {
      const next = await listingApi.listMine(page.nextCursor!);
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
      <Header />
      {load.status === "loading" && <p role="status" className="py-10 text-center text-sm text-muted">판매글을 불러오는 중입니다.</p>}
      {load.status === "error" && (
        <div className="grid justify-items-center gap-3">
          <ErrorNotice error={load.error} />
          <Button variant="outline" onClick={() => setAttempt((n) => n + 1)}>다시 불러오기</Button>
        </div>
      )}
      {load.status === "ready" && (load.page.items.length === 0 ? (
        <div className="grid gap-1 rounded-2xl border border-dashed border-line px-6 py-14 text-center">
          <p className="font-bold">아직 쓴 판매글이 없어요</p>
          <p className="text-sm text-muted">
            다 읽은 책을 <Link href="/listings/new" className="underline underline-offset-4 hover:text-accent-strong">판매해</Link> 보세요.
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
                    meta={statusLabels[item.status]}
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
