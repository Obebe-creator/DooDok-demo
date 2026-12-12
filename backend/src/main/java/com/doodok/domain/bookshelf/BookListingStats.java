package com.doodok.domain.bookshelf;

/** 책 하나의 판매 중 매물 수와 최저가 */
public record BookListingStats(Long bookId, long count, Integer lowestPrice) {

    static BookListingStats none(Long bookId) {
        return new BookListingStats(bookId, 0, null);
    }
}
