import { ConditionBadge, type ConditionGrade } from "@/components/ui";
import { Cover } from "./Cover";
import { discountRate, won } from "./price";

export type ListingCardProps = {
  /** 판매글 제목 */
  title: string;
  book: { title: string; author: string | null; coverImageUrl?: string | null; color?: string; listPrice: number | null };
  grade: ConditionGrade | null;
  /** 등급 뱃지 옆 문구 (예: 역삼동 · 3분 전) */
  meta: string;
  /** 아직 입력하지 않았으면 null */
  price: number | null;
};

/** 매물 카드. 홈 목록과 판매글 등록 미리보기가 함께 쓴다. 정가가 없으면 할인율 없이 가격만 보여 준다. */
export function ListingCard({ title, book, grade, meta, price }: ListingCardProps) {
  const discount = discountRate(price, book.listPrice);
  // 표지는 장식이라 낭독되지 않는다. 판매글 제목과 다를 때만 책 제목을 글로 보여 준다.
  const bookLine = [book.title !== title && book.title, book.author].filter(Boolean).join(" · ");
  return (
    <div className="grid gap-3">
      <div className="grid aspect-square place-items-center bg-cream-soft">
        <Cover title={book.title} author={book.author} imageUrl={book.coverImageUrl} color={book.color} className="aspect-[2/3] w-[55%]" />
      </div>
      <div className="grid gap-1">
        <p className="flex items-center gap-2 text-xs text-muted">
          {grade && <ConditionBadge grade={grade} />}
          {meta}
        </p>
        <h3 className="break-words text-lg font-bold">{title}</h3>
        {bookLine && <p className="text-sm text-muted">{bookLine}</p>}
        <p className="flex flex-wrap items-baseline gap-x-2">
          {discount !== null && <span className="font-bold text-accent-strong">{discount}%</span>}
          <span className="text-lg font-bold">{price === null ? "가격 미정" : won(price)}</span>
          {discount !== null && book.listPrice !== null && <s className="text-xs text-muted">정가 {won(book.listPrice)}</s>}
        </p>
      </div>
    </div>
  );
}
