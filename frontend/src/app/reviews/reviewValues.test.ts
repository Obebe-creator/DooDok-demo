import { describe, expect, it } from "vitest";
import type { BookResponse } from "@/lib/api";
import { dateLabel, emptyValues, reviewDateLabel, toContent, today, validate } from "./reviewValues";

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

describe("today", () => {
  it("UTC 시각을 서울 날짜로 바꾼다 (서울 새벽 작성 글이 전날로 보이지 않게)", () => {
    expect(today(new Date("2026-12-12T16:30:00Z"))).toBe("2026-12-13");
  });
});

describe("dateLabel", () => {
  it("날짜는 그대로, UTC 시각은 서울 날짜로 점 형식을 만든다", () => {
    expect(dateLabel("2026-12-03")).toBe("2026.12.03");
    expect(dateLabel("2026-12-12T16:30:00Z")).toBe("2026.12.13");
  });

  it("독후감은 읽은 날짜가 있으면 '읽음', 없으면 쓴 날짜", () => {
    expect(reviewDateLabel({ readDate: "2026-12-01", createdAt: "2026-12-12T16:30:00Z" })).toBe("2026.12.01 읽음");
    expect(reviewDateLabel({ readDate: null, createdAt: "2026-12-12T16:30:00Z" })).toBe("2026.12.13");
  });
});
