"use client";

import Link from "next/link";
import { RequireAuth } from "@/components/auth";
import { ListingSummaryCard } from "@/components/listing/ListingSummaryCard";
import { listingStatusLabels } from "@/components/listing/status";
import { Button, buttonClass, Container, ErrorNotice, LoadMore } from "@/components/ui";
import { listingApi } from "@/lib/api";
import { useCursorList } from "@/lib/useCursorList";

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
  const { load, more, loadMore, reload } = useCursorList(listingApi.listMine);

  return (
    <Container className={containerClass}>
      <Header />
      {load.status === "loading" && <p role="status" className="py-10 text-center text-sm text-muted">판매글을 불러오는 중입니다.</p>}
      {load.status === "error" && (
        <div className="grid justify-items-center gap-3">
          <ErrorNotice error={load.error} />
          <Button variant="outline" onClick={reload}>다시 불러오기</Button>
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
                <ListingSummaryCard item={item} meta={listingStatusLabels[item.status]} />
              </li>
            ))}
          </ul>
          {load.page.hasNext && <LoadMore more={more} onLoadMore={() => void loadMore()} />}
        </>
      ))}
    </Container>
  );
}
