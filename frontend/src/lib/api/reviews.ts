import { request } from "./http";
import type { Review, ReviewContent, ReviewCreateRequest } from "./types";

/** 독후감 API. 엔드포인트는 docs/06-api-spec.md 3-4 */
export const reviewApi = {
  /** 그 책은 내 서재의 읽은 책이 된다. */
  create(body: ReviewCreateRequest) {
    return request<Review>("/api/reviews", { method: "POST", body, auth: true });
  },

  /** 로그인 없이도 볼 수 있다. auth면 토큰을 실어 isMine을 채운다. 남의 비공개 글은 404 */
  get(id: number, auth: boolean) {
    return request<Review>(`/api/reviews/${id}`, { auth });
  },

  update(id: number, body: ReviewContent) {
    return request<Review>(`/api/reviews/${id}`, { method: "PATCH", body, auth: true });
  },

  remove(id: number) {
    return request<void>(`/api/reviews/${id}`, { method: "DELETE", auth: true });
  },
};
