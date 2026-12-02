package com.doodok.domain.listing;

import com.doodok.domain.book.Book;
import com.doodok.domain.user.User;
import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;
import java.util.List;

/**
 * 판매글 상세. 판매자 거래 통계(tradeCount, goodRate), 첨부 독후감(review), 내 채팅방(myChatRoomId)은
 * 거래 후기·독후감·채팅 기능을 만들 때 추가한다.
 */
public record ListingDetailResponse(
        Long id,
        String title,
        int price,
        ConditionGrade conditionGrade,
        @Schema(types = {"string", "null"}) String description,
        ListingStatus status,
        TradeMethod tradeMethod,
        @Schema(types = {"string", "null"}) String tradePlace,
        @Schema(types = {"integer", "null"}) Integer shippingFee,
        List<Image> images,
        BookInfo book,
        Seller seller,
        @JsonProperty("isMine") boolean isMine,
        Instant createdAt) {

    static ListingDetailResponse of(Listing listing, Long viewerId) {
        List<Image> images = listing.getImages().stream()
                .map(image -> new Image(image.getImageUrl(), image.getSortOrder()))
                .toList();
        return new ListingDetailResponse(listing.getId(), listing.getTitle(), listing.getPrice(),
                listing.getConditionGrade(), listing.getDescription(), listing.getStatus(), listing.getTradeMethod(),
                listing.getTradePlace(), listing.getShippingFee(), images, BookInfo.from(listing.getBook()),
                Seller.from(listing.getSeller()), listing.isSoldBy(viewerId), listing.getCreatedAt());
    }

    public record Image(String url, int sortOrder) {
    }

    public record BookInfo(
            Long id,
            String isbn13,
            String title,
            @Schema(types = {"string", "null"}) String author,
            @Schema(types = {"string", "null"}) String coverImageUrl,
            @Schema(types = {"integer", "null"}) Integer listPrice) {

        static BookInfo from(Book book) {
            return new BookInfo(book.getId(), book.getIsbn13(), book.getTitle(), book.getAuthor(),
                    book.getCoverImageUrl(), book.getListPrice());
        }
    }

    public record Seller(Long id, String nickname) {

        static Seller from(User user) {
            return new Seller(user.getId(), user.getNickname());
        }
    }
}
