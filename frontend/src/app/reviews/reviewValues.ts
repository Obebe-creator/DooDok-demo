import type { BookResponse, Review, ReviewContent, ReviewVisibility } from "@/lib/api";

/** 서버 검증(ReviewContent)과 같은 한도 */
export const CONTENT_LIMITS = { min: 10, max: 5000 } as const;

export type ReviewFormValues = {
  book: BookResponse | null;
  /** 0이면 아직 고르지 않음 */
  rating: number;
  /** YYYY-MM-DD. 비어 있으면 미입력 */
  readDate: string;
  visibility: ReviewVisibility;
  hasSpoiler: boolean;
  content: string;
};

/** 에러 키는 서버 fieldErrors의 field 이름과 같다. */
export type ReviewField = "bookId" | "rating" | "readDate" | "content";
export type ReviewFormErrors = Partial<Record<ReviewField, string>>;

export const emptyValues: ReviewFormValues = { book: null, rating: 0, readDate: "", visibility: "PUBLIC", hasSpoiler: false, content: "" };

export function valuesOf(review: Review): ReviewFormValues {
  return {
    // 수정 화면에서는 책을 바꿀 수 없어 표시용 값만 채운다.
    book: review.book as BookResponse,
    rating: review.rating,
    readDate: review.readDate ?? "",
    visibility: review.visibility,
    hasSpoiler: review.hasSpoiler,
    content: review.content ?? "",
  };
}

/** 서울 기준 날짜(YYYY-MM-DD). 서버가 미래 날짜를 막는 기준(Asia/Seoul)과 같다. createdAt(UTC)을 날짜로 보여 줄 때도 쓴다. */
export const today = (now = new Date()) => now.toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });

/** 화면용 날짜 2026.12.19. 날짜(YYYY-MM-DD)는 그대로, 시각(createdAt, UTC)은 서울 날짜로 바꾼다. */
export const dateLabel = (value: string) => (value.length === 10 ? value : today(new Date(value))).replaceAll("-", ".");

/** 독후감 날짜: 읽은 날짜가 있으면 "2026.12.19 읽음", 없으면 쓴 날짜 */
export const reviewDateLabel = ({ readDate, createdAt }: Pick<Review, "readDate" | "createdAt">) =>
  readDate ? `${dateLabel(readDate)} 읽음` : dateLabel(createdAt);

export function validate(values: ReviewFormValues, now = new Date()): ReviewFormErrors {
  const errors: ReviewFormErrors = {};
  const length = values.content.trim().length;
  if (!values.book) errors.bookId = "독후감을 쓸 책을 골라 주세요.";
  if (values.rating < 1) errors.rating = "별점을 골라 주세요.";
  if (values.readDate && values.readDate > today(now)) errors.readDate = "읽은 날짜는 오늘까지 고를 수 있어요.";
  if (length < CONTENT_LIMITS.min) errors.content = `${CONTENT_LIMITS.min}자 이상 써 주세요.`;
  else if (values.content.length > CONTENT_LIMITS.max) errors.content = `${CONTENT_LIMITS.max.toLocaleString()}자까지 쓸 수 있어요.`;
  return errors;
}

export function toContent(values: ReviewFormValues): ReviewContent {
  return {
    content: values.content.trim(),
    rating: values.rating,
    readDate: values.readDate || null,
    visibility: values.visibility,
    hasSpoiler: values.hasSpoiler,
  };
}
