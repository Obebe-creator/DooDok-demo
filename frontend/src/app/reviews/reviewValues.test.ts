import { describe, expect, it } from "vitest";
import type { BookResponse } from "@/lib/api";
import { emptyValues, toContent, today, validate } from "./reviewValues";

const book = { id: 1, title: "데미안" } as BookResponse;
const filled = { ...emptyValues, book, rating: 4, content: "열 글자를 넘는 독후감 본문" };

describe("validate", () => {
  it("빈 폼은 책·별점·본문을 요구한다", () => {
    expect(Object.keys(validate(emptyValues))).toEqual(["bookId", "rating", "content"]);
  });

  it("공백을 빼고 10자 미만이면 막는다", () => {
    expect(validate({ ...filled, content: "   짧은 글이에요   " }).content).toBeDefined();
  });

  it("서울 기준 오늘까지 허용하고 내일은 막는다", () => {
    // UTC 16:00 = 서울 다음 날 01:00
    const now = new Date("2026-12-13T16:00:00Z");
    expect(today(now)).toBe("2026-12-14");
    expect(validate({ ...filled, readDate: "2026-12-14" }, now).readDate).toBeUndefined();
    expect(validate({ ...filled, readDate: "2026-12-15" }, now).readDate).toBeDefined();
  });
});

describe("toContent", () => {
  it("빈 날짜는 null, 본문은 앞뒤 공백을 지운다", () => {
    expect(toContent({ ...filled, content: "  본문입니다 본문입니다  " })).toMatchObject({ readDate: null, content: "본문입니다 본문입니다" });
  });
});
