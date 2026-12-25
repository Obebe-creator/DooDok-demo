import Link from "next/link";
import type { ListingSummary } from "@/lib/api";
import { ListingCard } from "./ListingCard";

/** 매물 목록 항목: 판매글 상세로 가는 링크로 감싼 카드. meta는 등급 뱃지 옆 문구 */
export function ListingSummaryCard({ item, meta }: { item: ListingSummary; meta: string }) {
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
