import { won } from "@/components/listing/price";
import type { ListingDetailResponse } from "@/lib/api/types";

type Trade = Pick<ListingDetailResponse, "tradeMethod" | "tradePlace" | "shippingFee">;

/** 거래 방법을 줄 단위 문구로. BOTH는 직거래·택배 두 줄이다. */
export function tradeLines({ tradeMethod, tradePlace, shippingFee }: Trade): { label: string; value: string }[] {
  const lines = [];
  if (tradeMethod !== "DELIVERY") lines.push({ label: "직거래", value: tradePlace ?? "장소 협의" });
  if (tradeMethod !== "DIRECT") lines.push({ label: "택배", value: shippingFee ? `배송비 ${won(shippingFee)}` : "배송비 포함" });
  return lines;
}

export const statusLabels: Record<ListingDetailResponse["status"], string> = {
  ON_SALE: "판매 중",
  RESERVED: "예약 중",
  SOLD: "판매 완료",
  HIDDEN: "숨김",
};
