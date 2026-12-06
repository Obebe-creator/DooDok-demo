import { describe, expect, it } from "vitest";
import { discountRate, formatPrice, parsePrice } from "./price";

describe("parsePrice / formatPrice", () => {
  it("숫자만 남기고 쉼표를 붙인다", () => {
    expect(parsePrice("6,000원")).toBe("6000");
    expect(formatPrice("6000")).toBe("6,000");
    expect(formatPrice(parsePrice("1,234,567"))).toBe("1,234,567");
  });

  it("앞자리 0을 지우되 0 하나는 남긴다", () => {
    expect(parsePrice("007")).toBe("7");
    expect(parsePrice("000")).toBe("0");
  });

  it("빈 값과 숫자가 없는 값은 빈 문자열이다", () => {
    expect(parsePrice("")).toBe("");
    expect(parsePrice("abc")).toBe("");
    expect(formatPrice("")).toBe("");
  });

  it("너무 긴 입력은 9자리에서 자른다", () => {
    expect(parsePrice("12345678901")).toBe("123456789");
  });
});

describe("discountRate", () => {
  it("정가보다 싼 만큼을 소수점 버림으로 계산한다", () => {
    expect(discountRate(6000, 12000)).toBe(50);
    expect(discountRate(18000, 33000)).toBe(45);
    expect(discountRate(0, 12000)).toBe(100);
  });

  it("정가가 없거나, 정가 이상이거나, 1% 미만이면 null", () => {
    expect(discountRate(6000, null)).toBeNull();
    expect(discountRate(6000, 0)).toBeNull();
    expect(discountRate(12000, 12000)).toBeNull();
    expect(discountRate(15000, 12000)).toBeNull();
    expect(discountRate(11999, 12000)).toBeNull();
    expect(discountRate(null, 12000)).toBeNull();
  });
});
