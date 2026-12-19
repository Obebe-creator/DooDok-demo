export const sorts = [
  { value: "latest", label: "최근 독후감순" },
  { value: "count", label: "독후감 많은순" },
  { value: "rating", label: "별점 높은순" },
] as const;
export type Sort = (typeof sorts)[number]["value"];

export type BrowseQuery = { query: string; sort: Sort; page: number };

/** 주소창 쿼리를 읽는다. 모르는 값은 기본값으로. (서버 한도: 검색어 100자, page 1~1000) */
export function readBrowse(params: URLSearchParams): BrowseQuery {
  const sort = params.get("sort");
  const page = Number(params.get("page"));
  return {
    query: (params.get("query") ?? "").trim().slice(0, 100),
    sort: sorts.some((s) => s.value === sort) ? (sort as Sort) : "latest",
    page: Number.isInteger(page) && page >= 1 && page <= 1000 ? page : 1,
  };
}

/** 화면 주소와 API 요청에 함께 쓴다. 기본값은 빼서 주소를 짧게 둔다. */
export function toParams({ query, sort, page }: BrowseQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query) params.set("query", query);
  if (sort !== "latest") params.set("sort", sort);
  if (page > 1) params.set("page", String(page));
  return params;
}

/** 현재 페이지를 가운데 두고 최대 5개 번호 */
export function pageNumbers(current: number, total: number): number[] {
  const start = Math.max(1, Math.min(current - 2, total - 4));
  const end = Math.min(total, start + 4);
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}
