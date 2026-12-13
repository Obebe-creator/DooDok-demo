package com.doodok.domain.bookshelf;

import jakarta.validation.constraints.NotNull;

/** 다른 칸으로 옮긴다. */
public record BookshelfUpdateRequest(@NotNull(message = "옮길 곳을 선택해 주세요.") BookshelfStatus status) {
}
