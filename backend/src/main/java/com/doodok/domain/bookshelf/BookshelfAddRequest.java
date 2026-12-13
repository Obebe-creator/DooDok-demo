package com.doodok.domain.bookshelf;

import jakarta.validation.constraints.NotNull;

/** 책은 POST /api/books로 먼저 등록한 것이어야 한다. */
public record BookshelfAddRequest(
        @NotNull(message = "책을 선택해 주세요.") Long bookId,
        @NotNull(message = "담을 곳을 선택해 주세요.") BookshelfStatus status) {
}
