import { expect, it } from "vitest";
import { filledStars } from "./Stars";

it("평균 별점은 반올림해 채우고 0~5개로 묶는다", () => {
  expect([4, 4.6, 4.4, 4.5, 0, 7, -1].map(filledStars)).toEqual([4, 5, 4, 5, 0, 5, 0]);
});
