package com.doodok.domain.bookshelf;

import io.swagger.v3.oas.annotations.media.Schema;

/** 보낸 값만 바꾼다. */
public record BookshelfUpdateRequest(
        @Schema(types = {"string", "null"}) BookshelfStatus status,
        @Schema(types = {"boolean", "null"}) Boolean notifyOnListing) {
}
