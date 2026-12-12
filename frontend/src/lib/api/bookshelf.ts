import { request } from "./http";
import type { BookshelfAddRequest, BookshelfCounts, BookshelfItem, BookshelfPage, BookshelfStatus, BookshelfUpdateRequest } from "./types";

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

  /** 보낸 값만 바꾼다. 읽은 책으로 옮기면 입고 알림은 꺼진다. */
  update(id: number, body: BookshelfUpdateRequest) {
    return request<BookshelfItem>(`${base}/${id}`, { method: "PATCH", body, auth: true });
  },
};
