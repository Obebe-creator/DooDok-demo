import { isConditionGrade, type ConditionGrade } from "@/components/ui";

export const sorts = [
  { value: "latest", label: "최신순" },
  { value: "price_asc", label: "낮은 가격순" },
  { value: "price_desc", label: "높은 가격순" },
] as const;
export type Sort = (typeof sorts)[number]["value"];

export const tradeFilters = [
  { value: "", label: "전체" },
  { value: "DIRECT", label: "직거래" },
  { value: "DELIVERY", label: "택배" },
] as const;
export type TradeFilter = (typeof tradeFilters)[number]["value"];

/** bookId: 이 책의 매물만 (책 상세·서재에서 링크로 들어온다) */
export type Filters = { query: string; condition: ConditionGrade[]; tradeMethod: TradeFilter; sort: Sort; bookId: number | null };

/** 주소창 쿼리를 필터로 읽는다. 모르는 값은 버린다. (/listings?query=데미안 처럼 링크로도 들어온다) */
export function readFilters(params: URLSearchParams): Filters {
  const tradeMethod = params.get("tradeMethod");
  const sort = params.get("sort");
  const bookId = Number(params.get("bookId"));
  return {
    query: (params.get("query") ?? "").trim().slice(0, 100),
    condition: [...new Set((params.get("condition") ?? "").split(",").filter(isConditionGrade))],
    tradeMethod: tradeFilters.some((t) => t.value === tradeMethod) ? (tradeMethod as TradeFilter) : "",
    sort: sorts.some((s) => s.value === sort) ? (sort as Sort) : "latest",
    bookId: Number.isSafeInteger(bookId) && bookId > 0 ? bookId : null,
  };
}

/** 필터를 쿼리로. 기본값은 빼서 주소를 짧게 둔다. 화면 주소와 API 요청에 함께 쓴다. */
export function toParams({ query, condition, tradeMethod, sort, bookId }: Filters): URLSearchParams {
  const params = new URLSearchParams();
  if (bookId) params.set("bookId", String(bookId));
  if (query) params.set("query", query);
  if (condition.length) params.set("condition", condition.join(","));
  if (tradeMethod) params.set("tradeMethod", tradeMethod);
  if (sort !== "latest") params.set("sort", sort);
  return params;
}
