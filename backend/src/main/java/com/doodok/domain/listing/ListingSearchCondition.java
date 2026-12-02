package com.doodok.domain.listing;

import java.util.Set;

/** 목록 조회 조건. 빈 값(null)인 조건은 적용하지 않는다. statuses는 비어 있지 않다. */
public record ListingSearchCondition(
        String query,
        Set<ListingStatus> statuses,
        Set<ConditionGrade> conditions,
        TradeMethod tradeMethod,
        Integer minPrice,
        Integer maxPrice,
        Long sellerId,
        Long bookId,
        ListingSort sort,
        ListingCursor cursor,
        int size) {
}
