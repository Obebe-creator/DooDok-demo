import { request } from "./http";
import type { BookshelfAddRequest, BookshelfCounts, BookshelfItem, BookshelfPage, BookshelfStatus } from "./types";

const base = "/api/users/me/bookshelf";

/** 내 서재 API. 엔드포인트는 docs/06-api-spec.md 3-10. 내 서재 */
export const bookshelfApi = {
  list(status: BookshelfStatus, cursor?: string | null) {
    const params = new URLSearchParams({ status });
    if (cursor) params.set("cursor", cursor);
    return request<BookshelfPage>(`${base}?${params}`, { auth: true });
  },

  counts() {
    return request<BookshelfCounts>(`${base}/counts`, { auth: true });
  },

  /** 이미 담긴 책이면 409 BOOKSHELF_ITEM_EXISTS */
  add(body: BookshelfAddRequest) {
    return request<BookshelfItem>(base, { method: "POST", body, auth: true });
  },
};
