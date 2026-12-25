package com.doodok.domain.bookshelf;

import com.doodok.domain.book.Book;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;

/** 서재 항목. 판매 중 매물 수와 최저가, 이 책에 내가 쓴 최신 독후감 id(없으면 null)를 함께 준다. */
public record BookshelfItemResponse(
        Long id,
        BookshelfStatus status,
        BookSummary book,
        long onSaleCount,
        @Schema(types = {"integer", "null"}) Integer lowestPrice,
        @Schema(types = {"integer", "null"}) Long myReviewId,
        Instant createdAt) {

    static BookshelfItemResponse of(BookshelfItem item, BookListingStats stats, Long myReviewId) {
        return new BookshelfItemResponse(item.getId(), item.getStatus(),
                BookSummary.from(item.getBook()), stats.count(), stats.lowestPrice(), myReviewId, item.getCreatedAt());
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
