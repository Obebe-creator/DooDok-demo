import { ListingCard } from "@/components/listing/ListingCard";
import { Eyebrow } from "@/components/ui";
import { needsPlace, type ListingFormValues } from "./listingValues";

function meta({ tradeMethod, tradePlace }: ListingFormValues) {
  const place = needsPlace(tradeMethod) ? tradePlace.trim() : "택배";
  return place ? `${place} · 방금` : "방금";
}

/** 데스크톱 오른쪽 미리보기. 홈 목록과 같은 ListingCard에 입력값을 바로 넣는다. */
export function ListingPreview({ values }: { values: ListingFormValues }) {
  const { book } = values;
  return (
    <aside className="hidden md:block" aria-label="미리보기">
      <div className="sticky top-8 grid gap-4">
        <div className="grid gap-4 rounded-3xl border border-line bg-surface p-6 shadow-card">
          <div className="grid gap-1">
            <Eyebrow>Preview</Eyebrow>
            <p className="text-lg font-medium">목록에서 이렇게 보여요</p>
          </div>
          <ListingCard
            title={values.title.trim() || "제목을 입력해 주세요"}
            book={{
              title: book?.title ?? "책을 골라 주세요",
              author: book?.author ?? null,
              coverImageUrl: book?.coverImageUrl,
              listPrice: book?.listPrice ?? null,
            }}
            grade={values.conditionGrade}
            meta={meta(values)}
            price={values.price === "" ? null : Number(values.price)}
          />
        </div>
        <p className="text-[13px] leading-relaxed text-muted">
          입력하는 대로 카드가 바뀌어요. 사진이 없으면 책 표지가, 정가 정보가 없으면 할인율 없이 가격만 보여요.
        </p>
      </div>
    </aside>
  );
}
