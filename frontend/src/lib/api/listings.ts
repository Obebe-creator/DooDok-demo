import { request } from "./http";
import type { ListingCreateRequest, ListingDetailResponse } from "./types";

/** 판매글 API. 엔드포인트는 docs/06-api-spec.md 3-5. 매물 */
export const listingApi = {
  create(body: ListingCreateRequest) {
    return request<ListingDetailResponse>("/api/listings", { method: "POST", body, auth: true });
  },

  /** 로그인 없이도 볼 수 있다. auth면 토큰을 실어 isMine을 채운다. */
  get(id: number, auth: boolean) {
    return request<ListingDetailResponse>(`/api/listings/${id}`, { auth });
  },

  /** ON_SALE ↔ HIDDEN만 바꾼다. */
  changeVisibility(id: number, hidden: boolean) {
    return request<ListingDetailResponse>(`/api/listings/${id}/visibility`, { method: "PATCH", body: { hidden }, auth: true });
  },

  remove(id: number) {
    return request<void>(`/api/listings/${id}`, { method: "DELETE", auth: true });
  },
};
