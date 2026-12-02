package com.doodok.domain.listing;

import com.doodok.global.exception.BusinessException;
import com.doodok.global.exception.CommonErrorCode;

/**
 * 목록 커서. 최신순은 "31"(마지막 id), 가격순은 "5000_31"(마지막 가격_id).
 * 가격순에서 id만 쓰면 같은 가격의 판매글이 페이지 경계에서 빠지거나 겹치기 때문에 둘을 함께 쓴다.
 */
public record ListingCursor(Integer price, long id) {

    static ListingCursor parse(String value, ListingSort sort) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            if (!sort.byPrice()) {
                return new ListingCursor(null, Long.parseLong(value));
            }
            int separator = value.indexOf('_');
            if (separator < 0) {
                throw invalid();
            }
            return new ListingCursor(Integer.parseInt(value.substring(0, separator)),
                    Long.parseLong(value.substring(separator + 1)));
        } catch (NumberFormatException e) {
            throw invalid();
        }
    }

    static String of(ListingSummaryResponse last, ListingSort sort) {
        return sort.byPrice() ? last.price() + "_" + last.id() : String.valueOf(last.id());
    }

    private static BusinessException invalid() {
        return new BusinessException(CommonErrorCode.INVALID_INPUT, "커서 값이 올바르지 않습니다.");
    }
}
