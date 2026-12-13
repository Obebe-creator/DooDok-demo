package com.doodok.domain.review;

import com.doodok.domain.book.Book;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;
import java.time.LocalDate;

/**
 * 독후감. 상세와 목록이 같이 쓴다.
 * content는 이 책의 공개 독후감 목록에서 스포일러 글이면 null이다. (상세에서 본문을 본다)
 */
public record ReviewResponse(
        Long id,
        ReviewBook book,
        Writer writer,
        @Schema(types = {"string", "null"}) String content,
        int rating,
        @Schema(types = {"string", "null"}, format = "date") LocalDate readDate,
        ReviewVisibility visibility,
        boolean hasSpoiler,
        boolean isMine,
        Instant createdAt,
        Instant updatedAt) {

    static ReviewResponse of(Review review, Long viewerId) {
        return of(review, viewerId, review.getContent());
    }

    /** 스포일러 글은 본문을 빼고 보낸다. */
    static ReviewResponse withoutSpoiler(Review review, Long viewerId) {
        return of(review, viewerId, review.isHasSpoiler() ? null : review.getContent());
    }

    private static ReviewResponse of(Review review, Long viewerId, String content) {
        return new ReviewResponse(review.getId(), ReviewBook.from(review.getBook()),
                new Writer(review.getUser().getId(), review.getUser().getNickname()), content, review.getRating(),
                review.getReadDate(), review.getVisibility(), review.isHasSpoiler(), review.isWrittenBy(viewerId),
                review.getCreatedAt(), review.getUpdatedAt());
    }

    public record ReviewBook(Long id, String title, @Schema(types = {"string", "null"}) String author,
            @Schema(types = {"string", "null"}) String coverImageUrl) {

        static ReviewBook from(Book book) {
            return new ReviewBook(book.getId(), book.getTitle(), book.getAuthor(), book.getCoverImageUrl());
        }
    }

    @Schema(name = "ReviewWriter")
    public record Writer(Long id, String nickname) {
    }
}
