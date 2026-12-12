package com.doodok.domain.bookshelf;

import com.doodok.domain.book.Book;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;

/** 서재 항목. 판매 중 매물 수와 최저가를 함께 준다. 내 독후감 수는 독후감 기능을 만들 때 추가한다. */
public record BookshelfItemResponse(
        Long id,
        BookshelfStatus status,
        boolean notifyOnListing,
        BookSummary book,
        long onSaleCount,
        @Schema(types = {"integer", "null"}) Integer lowestPrice,
        Instant createdAt) {

    static BookshelfItemResponse of(BookshelfItem item, BookListingStats stats) {
        return new BookshelfItemResponse(item.getId(), item.getStatus(), item.isNotifyOnListing(),
                BookSummary.from(item.getBook()), stats.count(), stats.lowestPrice(), item.getCreatedAt());
    }

    /** 판매글 목록의 BookSummary와 스키마 이름이 겹치지 않게 따로 이름을 붙인다. */
    @Schema(name = "BookshelfBook")
    public record BookSummary(
            Long id,
            String title,
            @Schema(types = {"string", "null"}) String author,
            @Schema(types = {"string", "null"}) String coverImageUrl) {

        static BookSummary from(Book book) {
            return new BookSummary(book.getId(), book.getTitle(), book.getAuthor(), book.getCoverImageUrl());
        }
    }
}
