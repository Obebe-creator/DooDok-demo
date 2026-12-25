import Link from "next/link";
import type { ListingSummary } from "@/lib/api";
import { ListingCard } from "./ListingCard";
import { won } from "./price";

/** 매물 목록 항목: 판매글 상세로 가는 링크로 감싼 카드. meta(등급 뱃지 옆 문구)를 주지 않으면 거래 방법을 쓴다. */
export function ListingSummaryCard({ item, meta = tradeMeta(item) }: { item: ListingSummary; meta?: string }) {
  return (
    <Link href={`/listings/${item.id}`} className="block rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-strong">
      <ListingCard
        title={item.title}
        book={{ title: item.book.title, author: item.book.author, coverImageUrl: item.thumbnailUrl, listPrice: null }}
        grade={item.conditionGrade}
        meta={meta}
        price={item.price}
      />
    </Link>
  );
}

/** "직거래 · 택배 3,000원" */
function tradeMeta({ tradeMethod, shippingFee }: ListingSummary) {
  const parts = [];
  if (tradeMethod !== "DELIVERY") parts.push("직거래");
  if (tradeMethod !== "DIRECT") parts.push(shippingFee ? `택배 ${won(shippingFee)}` : "택배 배송비 포함");
  return parts.join(" · ");
}
