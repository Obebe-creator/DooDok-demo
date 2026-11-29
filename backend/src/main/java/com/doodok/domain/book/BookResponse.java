package com.doodok.domain.book;

import io.swagger.v3.oas.annotations.media.Schema;
import java.time.LocalDate;

public record BookResponse(
        Long id,
        String isbn13,
        String title,
        @Schema(types = {"string", "null"}) String author,
        @Schema(types = {"string", "null"}) String publisher,
        @Schema(types = {"string", "null"}) LocalDate publishedDate,
        @Schema(types = {"integer", "null"}) Integer listPrice,
        @Schema(types = {"string", "null"}) String coverImageUrl,
        @Schema(types = {"string", "null"}) String description,
        @Schema(types = {"string", "null"}) String category) {

    public static BookResponse from(Book book) {
        return new BookResponse(book.getId(), book.getIsbn13(), book.getTitle(), book.getAuthor(),
                book.getPublisher(), book.getPublishedDate(), book.getListPrice(), book.getCoverImageUrl(),
                book.getDescription(), book.getCategory());
    }
}
