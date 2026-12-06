import { request } from "./http";
import type { ListingCreateRequest, ListingDetailResponse } from "./types";

/** 판매글 API. 엔드포인트는 docs/06-api-spec.md 3-5. 매물 */
export const listingApi = {
  create(body: ListingCreateRequest) {
    return request<ListingDetailResponse>("/api/listings", { method: "POST", body, auth: true });
  },
};
