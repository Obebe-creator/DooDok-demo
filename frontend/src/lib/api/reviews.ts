import { request } from "./http";
import type { Review, ReviewBookPage, ReviewContent, ReviewCreateRequest, ReviewPage } from "./types";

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

  /** 독후감 둘러보기: 공개 독후감이 있는 책. 쿼리는 query, sort, page (로그인 없이) */
  listBooks(params: URLSearchParams) {
    return request<ReviewBookPage>(`/api/reviews/books?${params}`);
  },

  /** 내 독후감 최신순 (비공개 포함) */
  listMine(cursor?: string) {
    const params = new URLSearchParams(cursor ? { cursor } : {});
    return request<ReviewPage>(`/api/users/me/reviews?${params}`, { auth: true });
  },

  /** 이 책의 공개 독후감 최신순. 스포일러 글은 content가 null (로그인 없이) */
  listByBook(bookId: number, cursor?: string) {
    const params = new URLSearchParams(cursor ? { cursor } : {});
    return request<ReviewPage>(`/api/books/${bookId}/reviews?${params}`);
  },
};
