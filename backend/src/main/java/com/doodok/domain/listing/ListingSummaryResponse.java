package com.doodok.domain.listing;

import com.doodok.domain.book.Book;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;

/** 목록 항목. 채팅 수·독후감 첨부 여부는 해당 기능을 만들 때 추가한다. */
public record ListingSummaryResponse(
        Long id,
        String title,
        int price,
        ConditionGrade conditionGrade,
        ListingStatus status,
        TradeMethod tradeMethod,
        @Schema(types = {"integer", "null"}) Integer shippingFee,
        @Schema(types = {"string", "null"}) String thumbnailUrl,
        BookSummary book,
        Instant createdAt) {

    static ListingSummaryResponse of(Listing listing, String thumbnailUrl) {
        return new ListingSummaryResponse(listing.getId(), listing.getTitle(), listing.getPrice(),
                listing.getConditionGrade(), listing.getStatus(), listing.getTradeMethod(), listing.getShippingFee(),
                thumbnailUrl, BookSummary.from(listing.getBook()), listing.getCreatedAt());
    }

    public record BookSummary(Long id, String title, @Schema(types = {"string", "null"}) String author) {

        static BookSummary from(Book book) {
            return new BookSummary(book.getId(), book.getTitle(), book.getAuthor());
        }
    }
}
