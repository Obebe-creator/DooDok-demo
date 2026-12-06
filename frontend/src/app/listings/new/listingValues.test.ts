import { describe, expect, it } from "vitest";
import type { BookResponse } from "@/lib/api";
import { initialValues, isDirty, toCreateRequest, validate, type ListingFormValues } from "./listingValues";

const book: BookResponse = {
  id: 7, isbn13: "9788936434267", title: "아몬드", author: "손원평", publisher: "창비", publishedDate: "2017-03-31",
  listPrice: 12000, coverImageUrl: null, description: null, category: null,
};

const filled: ListingFormValues = {
  book,
  title: "  아몬드 · 한 번 읽고 깨끗해요 ",
  conditionGrade: "A",
  price: "6000",
  tradeMethod: "BOTH",
  tradePlace: " 역삼역 3번 출구 ",
  shippingFee: "3000",
  description: "   ",
};

describe("toCreateRequest", () => {
  it("둘 다면 장소·배송비를 모두 보내고, 공백은 다듬고, 빈 설명은 빼 둔다", () => {
    expect(toCreateRequest(filled)).toEqual({
      bookId: 7, title: "아몬드 · 한 번 읽고 깨끗해요", price: 6000, conditionGrade: "A",
      tradeMethod: "BOTH", tradePlace: "역삼역 3번 출구", shippingFee: 3000,
    });
  });

  it("직거래면 배송비를, 택배면 장소를 화면에 남아 있어도 보내지 않는다", () => {
    const direct = toCreateRequest({ ...filled, tradeMethod: "DIRECT" });
    expect(direct).toMatchObject({ tradePlace: "역삼역 3번 출구" });
    expect(direct).not.toHaveProperty("shippingFee");

    const delivery = toCreateRequest({ ...filled, tradeMethod: "DELIVERY", shippingFee: "0" });
    expect(delivery).toMatchObject({ shippingFee: 0 });
    expect(delivery).not.toHaveProperty("tradePlace");
  });

  it("가격 0(나눔)과 설명을 그대로 보낸다", () => {
    expect(toCreateRequest({ ...filled, price: "0", description: " 밑줄 없어요 " })).toMatchObject({ price: 0, description: "밑줄 없어요" });
  });
});

describe("validate", () => {
  it("다 채우면 에러가 없다", () => {
    expect(validate(filled)).toEqual({});
  });

  it("빈 폼은 필수 칸마다 에러를 서버 field 이름으로 낸다", () => {
    expect(Object.keys(validate(initialValues)).sort()).toEqual(["bookId", "conditionGrade", "price", "title", "tradePlace"]);
  });

  it("거래 방법에 필요한 칸만 검사한다", () => {
    expect(validate({ ...filled, tradeMethod: "DELIVERY", tradePlace: "" })).toEqual({});
    expect(validate({ ...filled, tradeMethod: "DIRECT", shippingFee: "" })).toEqual({});
    expect(validate({ ...filled, tradeMethod: "BOTH", shippingFee: "" })).toHaveProperty("shippingFee");
  });

  it("한도를 넘으면 막는다", () => {
    expect(validate({ ...filled, price: "10000001" })).toHaveProperty("price");
    expect(validate({ ...filled, shippingFee: "100001" })).toHaveProperty("shippingFee");
    expect(validate({ ...filled, title: "가".repeat(101) })).toHaveProperty("title");
    expect(validate({ ...filled, description: "가".repeat(2001) })).toHaveProperty("description");
  });
});

describe("isDirty", () => {
  it("처음 값이면 false, 하나라도 바뀌면 true", () => {
    expect(isDirty(initialValues)).toBe(false);
    expect(isDirty({ ...initialValues, title: "아" })).toBe(true);
    expect(isDirty({ ...initialValues, tradeMethod: "BOTH" })).toBe(true);
    expect(isDirty({ ...initialValues, book })).toBe(true);
  });

  it("책은 같은 도서면 새 객체여도 바뀌지 않은 것으로 본다", () => {
    expect(isDirty({ ...initialValues, book: { ...book } }, { ...initialValues, book })).toBe(false);
  });
});
