/** 채울 별 개수(0~5). 평균 별점(4.6)처럼 소수면 반올림한다. */
export const filledStars = (rating: number) => Math.min(5, Math.max(0, Math.round(rating)));

/** 별점 ★★★★☆. 화면 낭독기에는 "별점 4.6점"처럼 숫자로 읽힌다. */
export function Stars({ rating, className }: { rating: number; className?: string }) {
  const filled = filledStars(rating);
  return (
    <span className={className}>
      <span aria-hidden="true">
        <span className="text-accent">{"★".repeat(filled)}</span>
        <span className="text-line">{"★".repeat(5 - filled)}</span>
      </span>
      <span className="sr-only">별점 {rating}점</span>
    </span>
  );
}
