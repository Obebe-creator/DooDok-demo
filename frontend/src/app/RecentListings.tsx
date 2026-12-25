"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ListingSummaryCard } from "@/components/listing/ListingSummaryCard";
import { listingApi, type ListingSummary } from "@/lib/api";

/** 홈 "지금, 이웃의 책장에서": 최근 판매 중 매물 4개. 실패하면 둘러보기로 안내만 한다. */
export function RecentListings() {
  const [items, setItems] = useState<ListingSummary[] | "loading" | "error">("loading");

  useEffect(() => {
    let current = true;
    listingApi.search(new URLSearchParams({ size: "4" })).then(
      (page) => current && setItems(page.items),
      () => current && setItems("error"),
    );
    return () => {
      current = false;
    };
  }, []);

  if (items === "loading") return <p role="status" className="py-10 text-sm text-muted">매물을 불러오는 중입니다.</p>;
  if (items === "error") return <p className="py-10 text-sm text-muted">매물을 불러오지 못했어요. 아래 둘러보기에서 다시 확인해 주세요.</p>;
  if (items.length === 0) {
    return (
      <p className="py-10 text-sm text-muted">
        아직 올라온 매물이 없어요. <Link href="/listings/new" className="underline underline-offset-4 hover:text-accent-strong">첫 책을 판매해</Link> 보세요.
      </p>
    );
  }
  return (
    <ul className="grid grid-cols-2 gap-x-5 gap-y-8 lg:grid-cols-4">
      {items.map((item) => (
        <li key={item.id}>
          <ListingSummaryCard item={item} />
        </li>
      ))}
    </ul>
  );
}
