package com.doodok.domain.book;

import io.swagger.v3.oas.annotations.media.Schema;

/**
 * 책 상세의 숫자들: 공개 독후감 수·평균 별점(소수 첫째 자리), 판매 중 매물 수·최저가.
 * 독후감·매물이 없으면 averageRating·lowestPrice는 null이다.
 */
public record BookStatsResponse(
        Long reviewCount,
        @Schema(types = {"number", "null"}) Double averageRating,
        Long onSaleCount,
        @Schema(types = {"integer", "null"}) Integer lowestPrice) {

    BookStatsResponse roundRating() {
        return averageRating == null ? this
                : new BookStatsResponse(reviewCount, Math.round(averageRating * 10) / 10.0, onSaleCount, lowestPrice);
    }
}
