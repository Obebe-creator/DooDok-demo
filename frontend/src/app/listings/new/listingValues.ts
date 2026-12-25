import type { ConditionGrade } from "@/components/ui";
import type { BookResponse, ListingCreateRequest, ListingDetailResponse, ListingUpdateRequest, TradeMethod } from "@/lib/api";

/** 서버 검증(ListingCreateRequest)과 같은 한도 */
export const LIMITS = { title: 100, description: 2000, tradePlace: 100, price: 10_000_000, shippingFee: 100_000 } as const;

export type ListingFormValues = {
  book: BookResponse | null;
  title: string;
  conditionGrade: ConditionGrade | null;
  /** 숫자만 담은 문자열. 비어 있으면 미입력 */
  price: string;
  tradeMethod: TradeMethod;
  tradePlace: string;
  shippingFee: string;
  description: string;
};

/** 에러 키는 서버 fieldErrors의 field 이름과 같다. 그래서 서버 에러를 같은 칸에 그대로 붙인다. */
export type ListingField = "bookId" | "title" | "conditionGrade" | "price" | "tradeMethod" | "tradePlace" | "shippingFee" | "description";
export type ListingFormErrors = Partial<Record<ListingField, string>>;

/** 칸의 id. 에러 문구 연결(aria-describedby)과, 제출 시 첫 번째 에러 칸으로 포커스를 옮길 때 쓴다. */
export const fieldIds: Record<ListingField, string> = {
  bookId: "listing-book",
  title: "listing-title",
  conditionGrade: "listing-condition-S",
  price: "listing-price",
  tradeMethod: "listing-trade-DIRECT",
  tradePlace: "listing-place",
  shippingFee: "listing-shipping",
  description: "listing-description",
};
export const errorId = (field: ListingField) => `${fieldIds[field]}-error`;

export const initialValues: ListingFormValues = {
  book: null,
  title: "",
  conditionGrade: null,
  price: "",
  tradeMethod: "DIRECT",
  tradePlace: "",
  shippingFee: "",
  description: "",
};

/** 거래 방법별로 필요한 칸. Listing.create와 같은 규칙이다. (DIRECT: 장소, DELIVERY: 배송비, BOTH: 둘 다) */
export const needsPlace = (method: TradeMethod) => method !== "DELIVERY";
export const needsShippingFee = (method: TradeMethod) => method !== "DIRECT";

export function isDirty(values: ListingFormValues, initial: ListingFormValues = initialValues): boolean {
  return (Object.keys(initial) as (keyof ListingFormValues)[]).some((key) =>
    key === "book" ? values.book?.id !== initial.book?.id : values[key] !== initial[key],
  );
}

export function validate(values: ListingFormValues): ListingFormErrors {
  const errors: ListingFormErrors = {};
  const title = values.title.trim();
  const place = values.tradePlace.trim();

  if (!values.book) errors.bookId = "판매할 책을 골라 주세요.";
  if (!title) errors.title = "제목을 입력해 주세요.";
  else if (title.length > LIMITS.title) errors.title = `${LIMITS.title}자 이하로 입력해 주세요.`;
  if (!values.conditionGrade) errors.conditionGrade = "책 상태를 골라 주세요.";
  if (values.price === "") errors.price = "가격을 입력해 주세요. 나눔이면 0을 입력해요.";
  else if (Number(values.price) > LIMITS.price) errors.price = "10,000,000원 이하로 입력해 주세요.";
  if (needsPlace(values.tradeMethod)) {
    if (!place) errors.tradePlace = "거래 장소를 입력해 주세요.";
    else if (place.length > LIMITS.tradePlace) errors.tradePlace = `${LIMITS.tradePlace}자 이하로 입력해 주세요.`;
  }
  if (needsShippingFee(values.tradeMethod)) {
    if (values.shippingFee === "") errors.shippingFee = "배송비를 입력해 주세요. 배송비 포함이면 0을 입력해요.";
    else if (Number(values.shippingFee) > LIMITS.shippingFee) errors.shippingFee = "100,000원 이하로 입력해 주세요.";
  }
  if (values.description.trim().length > LIMITS.description) errors.description = `${LIMITS.description}자 이하로 입력해 주세요.`;
  return errors;
}

/** 수정 폼의 처음 값. 책은 바꿀 수 없어 판매글이 주는 값만 채운다. (출판사·출간일 등은 null) */
export function valuesOf(listing: ListingDetailResponse): ListingFormValues {
  return {
    book: { ...listing.book, publisher: null, publishedDate: null, description: null, category: null },
    title: listing.title,
    conditionGrade: listing.conditionGrade,
    price: String(listing.price),
    tradeMethod: listing.tradeMethod,
    tradePlace: listing.tradePlace ?? "",
    shippingFee: listing.shippingFee === null ? "" : String(listing.shippingFee),
    description: listing.description ?? "",
  };
}

/** 수정 요청. 보내지 않은 이미지는 서버가 지우므로 지금 이미지를 그대로 다시 보낸다. */
export function toUpdateRequest(values: ListingFormValues, listing: ListingDetailResponse): ListingUpdateRequest {
  return {
    ...toFields(values),
    imageUrls: [...listing.images].sort((a, b) => a.sortOrder - b.sortOrder).map((image) => image.url),
  };
}

export function toCreateRequest(values: ListingFormValues): ListingCreateRequest {
  if (!values.book) throw new Error("validate를 먼저 통과해야 합니다.");
  return { bookId: values.book.id, ...toFields(values) };
}

/**
 * 등록·수정이 함께 보내는 칸. validate를 통과한 값만 넣는다.
 * 거래 방법에 맞지 않는 칸은 화면에 남아 있어도 보내지 않는다. (서버는 보내면 INVALID_TRADE_OPTION)
 */
function toFields(values: ListingFormValues): ListingUpdateRequest {
  if (!values.conditionGrade) throw new Error("validate를 먼저 통과해야 합니다.");
  const description = values.description.trim();
  return {
    title: values.title.trim(),
    price: Number(values.price),
    conditionGrade: values.conditionGrade,
    tradeMethod: values.tradeMethod,
    ...(description && { description }),
    ...(needsPlace(values.tradeMethod) && { tradePlace: values.tradePlace.trim() }),
    ...(needsShippingFee(values.tradeMethod) && { shippingFee: Number(values.shippingFee) }),
  };
}
