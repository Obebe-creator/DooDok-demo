import { expect, it } from "vitest";
import { pageNumbers, readBrowse, toParams } from "./browse";

it("모르는 정렬·잘못된 페이지는 기본값으로 읽고, 기본값은 주소에서 뺀다", () => {
  const read = readBrowse(new URLSearchParams("query=%20데미안%20&sort=price&page=0"));
  expect(read).toEqual({ query: "데미안", sort: "latest", page: 1 });
  expect(toParams(read).toString()).toBe("query=%EB%8D%B0%EB%AF%B8%EC%95%88");
  expect(readBrowse(new URLSearchParams("sort=rating&page=3"))).toEqual({ query: "", sort: "rating", page: 3 });
  expect(readBrowse(new URLSearchParams("page=1.5")).page).toBe(1);
});

it("페이지 번호는 현재 페이지를 가운데 두고 끝에서는 안쪽으로 붙인다", () => {
  expect(pageNumbers(1, 1)).toEqual([1]);
  expect(pageNumbers(1, 3)).toEqual([1, 2, 3]);
  expect(pageNumbers(5, 10)).toEqual([3, 4, 5, 6, 7]);
  expect(pageNumbers(10, 10)).toEqual([6, 7, 8, 9, 10]);
  expect(pageNumbers(1, 10)).toEqual([1, 2, 3, 4, 5]);
});
