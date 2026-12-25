import { request } from "./http";
import type { BookResponse, BookSearchResponse, BookStats } from "./types";

/** 도서 API. 엔드포인트는 docs/06-api-spec.md 3-3. 도서 */
export const bookApi = {
  /** 외부(카카오) 도서 검색. DB에는 저장하지 않는다. */
  search(query: string, page = 1) {
    const params = new URLSearchParams({ query, page: String(page) });
    return request<BookSearchResponse>(`/api/books/search?${params}`, { auth: true });
  },

  /** 등록된 도서 한 권 (로그인 없이) */
  get(id: number) {
    return request<BookResponse>(`/api/books/${id}`);
  },

  /** 공개 독후감 수·평균 별점, 판매 중 매물 수·최저가 (로그인 없이) */
  stats(id: number) {
    return request<BookStats>(`/api/books/${id}/stats`);
  },

  /** ISBN으로 도서를 등록한다. 이미 있으면 기존 도서를 돌려준다. */
  register(isbn13: string) {
    return request<BookResponse>("/api/books", { method: "POST", body: { isbn13 }, auth: true });
  },
};
