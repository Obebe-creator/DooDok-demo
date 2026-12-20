package com.doodok.domain.book;

import io.swagger.v3.oas.annotations.media.Schema;
import java.time.LocalDate;
import java.util.List;

/** 외부 검색 결과를 그대로 보여준다. DB에는 저장하지 않는다. */
public record BookSearchResponse(List<Item> items, int page, boolean hasNext) {

    public record Item(
            String isbn13,
            String title,
            @Schema(types = {"string", "null"}) String author,
            @Schema(types = {"string", "null"}) String publisher,
            @Schema(types = {"string", "null"}) String coverImageUrl,
            @Schema(types = {"integer", "null"}) Integer listPrice,
            @Schema(types = {"string", "null"}, description = "판본 구별용 출간일") LocalDate publishedDate) {
    }

    static BookSearchResponse of(BookSearchClient.Page result, int page) {
        List<Item> items = result.items().stream()
                .map(b -> new Item(b.isbn13(), b.title(), b.author(), b.publisher(), b.coverImageUrl(), b.listPrice(),
                        b.publishedDate()))
                .toList();
        return new BookSearchResponse(items, page, result.hasNext());
    }
}
