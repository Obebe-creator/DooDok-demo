import { describe, expect, it } from "vitest";
import { tradeLines } from "./tradeInfo";

describe("tradeLines", () => {
  it("직거래는 장소만 보여 준다", () => {
    expect(tradeLines({ tradeMethod: "DIRECT", tradePlace: "역삼역", shippingFee: null })).toEqual([{ label: "직거래", value: "역삼역" }]);
  });

  it("택배 배송비가 0이면 배송비 포함", () => {
    expect(tradeLines({ tradeMethod: "DELIVERY", tradePlace: null, shippingFee: 0 })).toEqual([{ label: "택배", value: "배송비 포함" }]);
  });

  it("둘 다면 직거래·택배 두 줄", () => {
    expect(tradeLines({ tradeMethod: "BOTH", tradePlace: "신촌역", shippingFee: 3000 })).toEqual([
      { label: "직거래", value: "신촌역" },
      { label: "택배", value: "배송비 3,000원" },
    ]);
  });
});
