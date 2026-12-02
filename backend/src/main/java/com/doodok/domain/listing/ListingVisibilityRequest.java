package com.doodok.domain.listing;

import jakarta.validation.constraints.NotNull;

/** true면 숨기고, false면 다시 판매 중으로 올린다. */
public record ListingVisibilityRequest(@NotNull(message = "필수 값입니다.") Boolean hidden) {
}
