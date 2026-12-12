package com.doodok.domain.bookshelf;

import com.doodok.global.exception.ErrorCode;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

@Getter
@RequiredArgsConstructor
public enum BookshelfErrorCode implements ErrorCode {

    BOOKSHELF_ITEM_NOT_FOUND(HttpStatus.NOT_FOUND, "서재에 없는 책입니다."),
    BOOKSHELF_ITEM_EXISTS(HttpStatus.CONFLICT, "이미 서재에 담긴 책입니다.");

    private final HttpStatus status;
    private final String message;

    @Override
    public String getCode() {
        return name();
    }
}
