import Link from "next/link";
import { Cover } from "@/components/listing/Cover";
import { won } from "@/components/listing/price";
import { buttonClass } from "@/components/ui";
import type { BookshelfItem } from "@/lib/api";

const readLinkClass = buttonClass({ variant: "ghost", size: "sm", className: "px-0 font-bold text-accent-strong hover:bg-transparent hover:text-brand" });

/** 서재 책 한 권. 읽고 싶은 책은 매물 정보, 읽은 책은 내 독후감(쓴 경우)과 판매하기를 보여 준다. */
export function BookshelfCard({ item }: { item: BookshelfItem }) {
  const { book } = item;

  return (
    <article className="grid gap-3">
      <div className="grid aspect-square place-items-center bg-cream-soft">
        <Cover title={book.title} author={book.author} imageUrl={book.coverImageUrl} className="aspect-[2/3] w-[55%] p-3 text-[13px]" />
      </div>
      <div className="grid gap-1">
        <h3 className="break-words text-base font-bold leading-snug">{book.title}</h3>
        {item.status === "READ" ? (
          <p className="text-[13px] text-muted">{formatMonth(item.createdAt)} 담음</p>
        ) : (
          book.author && <p className="text-[13px] text-muted">{book.author}</p>
        )}
      </div>

      {item.status === "WANT_TO_READ" &&
        (item.onSaleCount > 0 ? (
          <Link
            href={`/listings?bookId=${book.id}&sort=price_asc`}
            className="w-fit text-sm font-bold text-accent-strong underline-offset-4 hover:underline"
          >
            매물 {item.onSaleCount}개{item.lowestPrice !== null && ` · 최저 ${won(item.lowestPrice)}`}
          </Link>
        ) : (
          <p className="text-[13px] text-muted">아직 매물이 없어요</p>
        ))}

      {item.status === "READ" && (
        <div className="flex flex-wrap gap-4">
          {item.myReviewId !== null && (
            <Link href={`/reviews/${item.myReviewId}`} className={readLinkClass}>내 독후감</Link>
          )}
          <Link href="/listings/new" className={readLinkClass}>판매하기</Link>
        </div>
      )}
    </article>
  );
}

function formatMonth(iso: string) {
  const date = new Date(iso);
  return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, "0")}`;
}
