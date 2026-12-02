package com.doodok.domain.listing;

import com.doodok.global.exception.ErrorCode;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

@Getter
@RequiredArgsConstructor
public enum ListingErrorCode implements ErrorCode {

    INVALID_TRADE_OPTION(HttpStatus.BAD_REQUEST, "거래 방법과 장소·배송비 조합이 올바르지 않습니다."),
    LISTING_NOT_FOUND(HttpStatus.NOT_FOUND, "판매글을 찾을 수 없습니다."),
    LISTING_NOT_EDITABLE(HttpStatus.CONFLICT, "판매 중인 판매글만 수정할 수 있습니다."),
    LISTING_RESERVED(HttpStatus.CONFLICT, "예약 중인 판매글은 삭제할 수 없습니다.");

    private final HttpStatus status;
    private final String message;

    @Override
    public String getCode() {
        return name();
    }
}
