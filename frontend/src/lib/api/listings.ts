import { request } from "./http";
import type { ListingCreateRequest, ListingDetailResponse, ListingPage, ListingUpdateRequest } from "./types";

/** 판매글 API. 엔드포인트는 docs/06-api-spec.md 3-5. 매물 */
export const listingApi = {
  /** 매물 목록·검색. 로그인 없이 볼 수 있다. 조건은 docs/06-api-spec.md GET /listings 쿼리 그대로 */
  search(params: URLSearchParams) {
    return request<ListingPage>(`/api/listings?${params}`);
  },

  /** 내 판매글 최신순 (숨김·예약·판매 완료 포함, 삭제 제외) */
  listMine(cursor?: string) {
    const params = new URLSearchParams(cursor ? { cursor } : {});
    return request<ListingPage>(`/api/users/me/listings?${params}`, { auth: true });
  },

  create(body: ListingCreateRequest) {
    return request<ListingDetailResponse>("/api/listings", { method: "POST", body, auth: true });
  },

  /** 판매자만, 판매 중일 때만. 보내지 않은 선택 값(설명·장소·배송비·이미지)은 비워진다. */
  update(id: number, body: ListingUpdateRequest) {
    return request<ListingDetailResponse>(`/api/listings/${id}`, { method: "PATCH", body, auth: true });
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
