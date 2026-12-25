import type { ListingSummary } from "@/lib/api";

export const listingStatusLabels: Record<ListingSummary["status"], string> = {
  ON_SALE: "판매 중",
  RESERVED: "예약 중",
  SOLD: "판매 완료",
  HIDDEN: "숨김",
};
