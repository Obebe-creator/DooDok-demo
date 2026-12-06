/** 12000 → "12,000원" */
export const won = (value: number) => `${value.toLocaleString("ko-KR")}원`;

/** 입력값에서 숫자만 남긴다. 앞자리 0은 지우고("007" → "7"), 9자리까지만 받는다. */
export function parsePrice(input: string): string {
  return input.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 9);
}

/** "12000" → "12,000". 빈 값은 그대로 둔다. */
export function formatPrice(digits: string): string {
  return digits === "" ? "" : Number(digits).toLocaleString("ko-KR");
}

/** 정가 대비 할인율(%). 소수점은 버려서 과장하지 않는다. 정가가 없거나, 정가 이상이거나, 1% 미만이면 null */
export function discountRate(price: number | null, listPrice: number | null): number | null {
  if (price === null || !listPrice || price >= listPrice) return null;
  const rate = Math.floor((1 - price / listPrice) * 100);
  return rate >= 1 ? rate : null;
}
