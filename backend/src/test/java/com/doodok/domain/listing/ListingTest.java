package com.doodok.domain.listing;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.doodok.global.exception.BusinessException;
import com.doodok.global.exception.CommonErrorCode;
import com.doodok.global.exception.ErrorCode;
import com.doodok.global.util.LikeUtils;
import java.util.List;
import org.assertj.core.api.ThrowableAssert.ThrowingCallable;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.test.util.ReflectionTestUtils;

/** 거래 방법 조합 규칙과 커서 해석. DB 없이 실행한다. */
class ListingTest {

    @ParameterizedTest(name = "{0}, 장소={1}, 배송비={2}")
    @CsvSource(nullValues = "null", value = {
            "DIRECT, 신촌역, null",
            "DELIVERY, null, 0",
            "DELIVERY, null, 3000",
            "BOTH, 신촌역, 3000",
    })
    @DisplayName("거래 방법별 필수 값이 맞으면 통과한다")
    void validTradeOptions(TradeMethod method, String place, Integer shippingFee) {
        assertThatCode(() -> Listing.validateTradeOption(method, place, shippingFee)).doesNotThrowAnyException();
    }

    @ParameterizedTest(name = "{0}, 장소={1}, 배송비={2}")
    @CsvSource(nullValues = "null", value = {
            "DIRECT, null, null",
            "DIRECT, 신촌역, 3000",
            "DELIVERY, null, null",
            "DELIVERY, 신촌역, 3000",
            "BOTH, null, 3000",
            "BOTH, 신촌역, null",
    })
    @DisplayName("거래 방법별 필수 값이 빠지거나 보내지 않아야 할 값이 있으면 INVALID_TRADE_OPTION")
    void invalidTradeOptions(TradeMethod method, String place, Integer shippingFee) {
        assertThatThrownBy(() -> Listing.validateTradeOption(method, place, shippingFee))
                .isInstanceOf(BusinessException.class)
                .extracting(e -> ((BusinessException) e).getErrorCode())
                .isEqualTo(ListingErrorCode.INVALID_TRADE_OPTION);
    }

    @Test
    @DisplayName("최신순 커서는 id, 가격순 커서는 가격_id")
    void parseCursor() {
        assertThat(ListingCursor.parse(null, ListingSort.LATEST)).isNull();
        assertThat(ListingCursor.parse("31", ListingSort.LATEST)).isEqualTo(new ListingCursor(null, 31L));
        assertThat(ListingCursor.parse("5000_31", ListingSort.PRICE_ASC)).isEqualTo(new ListingCursor(5000, 31L));

        for (String invalid : new String[] {"abc", "5000"}) {
            assertThatThrownBy(() -> ListingCursor.parse(invalid, ListingSort.PRICE_DESC))
                    .isInstanceOf(BusinessException.class)
                    .extracting(e -> ((BusinessException) e).getErrorCode())
                    .isEqualTo(CommonErrorCode.INVALID_INPUT);
        }
        assertThatThrownBy(() -> ListingCursor.parse("5000_31", ListingSort.LATEST))
                .isInstanceOf(BusinessException.class);
    }

    @Test
    @DisplayName("예약 중이면 수정·삭제·숨김을 막고, 판매 완료면 수정·숨김을 막는다")
    void blockedWhileReservedOrSold() {
        Listing reserved = listingIn(ListingStatus.RESERVED);
        assertErrorCode(() -> reserved.update("t", 1000, ConditionGrade.A, null, TradeMethod.DIRECT, "신촌역", null,
                List.of()), ListingErrorCode.LISTING_NOT_EDITABLE);
        assertErrorCode(reserved::delete, ListingErrorCode.LISTING_RESERVED);
        assertErrorCode(() -> reserved.changeVisibility(true), ListingErrorCode.LISTING_NOT_EDITABLE);

        Listing sold = listingIn(ListingStatus.SOLD);
        assertErrorCode(() -> sold.changeVisibility(false), ListingErrorCode.LISTING_NOT_EDITABLE);
        sold.delete();
        assertThat(sold.getDeletedAt()).isNotNull();
    }

    private static Listing listingIn(ListingStatus status) {
        Listing listing = Listing.create(null, null, "데미안", 5000, ConditionGrade.A, null, TradeMethod.DIRECT,
                "신촌역", null, List.of());
        ReflectionTestUtils.setField(listing, "status", status);
        return listing;
    }

    private static void assertErrorCode(ThrowingCallable call, ErrorCode expected) {
        assertThatThrownBy(call)
                .isInstanceOf(BusinessException.class)
                .extracting(e -> ((BusinessException) e).getErrorCode())
                .isEqualTo(expected);
    }

    @Test
    @DisplayName("검색어의 %, _, \\ 는 글자 그대로 찾는다")
    void escapeLike() {
        assertThat(LikeUtils.escape("100%_a\\b")).isEqualTo("100\\%\\_a\\\\b");
    }
}
