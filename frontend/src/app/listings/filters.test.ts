import { describe, expect, it } from "vitest";
import { readFilters, toParams } from "./filters";

describe("readFilters / toParams", () => {
  it("모르는 값은 버리고 기본값으로 읽는다", () => {
    const filters = readFilters(new URLSearchParams("condition=S,X,S&tradeMethod=BOTH&sort=hot&query=%20헤세%20"));
    expect(filters).toEqual({ query: "헤세", condition: ["S"], tradeMethod: "", sort: "latest", bookId: null });
    expect(readFilters(new URLSearchParams("bookId=1.5")).bookId).toBeNull();
    expect(readFilters(new URLSearchParams("bookId=-3")).bookId).toBeNull();
  });

  it("기본값은 쿼리에서 빼고, 읽은 그대로 다시 쓴다", () => {
    expect(toParams(readFilters(new URLSearchParams(""))).toString()).toBe("");
    const params = "bookId=7&query=%EB%8D%B0%EB%AF%B8%EC%95%88&condition=S%2CA&tradeMethod=DELIVERY&sort=price_asc";
    expect(toParams(readFilters(new URLSearchParams(params))).toString()).toBe(params);
  });
});
