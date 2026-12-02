package com.doodok.domain.listing;

import com.doodok.global.exception.ErrorCode;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

@Getter
@RequiredArgsConstructor
public enum ListingErrorCode implements ErrorCode {

    INVALID_TRADE_OPTION(HttpStatus.BAD_REQUEST, "거래 방법과 장소·배송비 조합이 올바르지 않습니다."),
    LISTING_NOT_FOUND(HttpStatus.NOT_FOUND, "판매글을 찾을 수 없습니다.");

    private final HttpStatus status;
    private final String message;

    @Override
    public String getCode() {
        return name();
    }
}
