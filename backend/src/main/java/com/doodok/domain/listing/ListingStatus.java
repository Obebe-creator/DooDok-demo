package com.doodok.domain.listing;

/** ON_SALE(판매 중), RESERVED(예약 중), SOLD(판매 완료), HIDDEN(숨김). 예약·판매 완료는 거래 API로만 바뀐다. */
public enum ListingStatus {
    ON_SALE, RESERVED, SOLD, HIDDEN
}
