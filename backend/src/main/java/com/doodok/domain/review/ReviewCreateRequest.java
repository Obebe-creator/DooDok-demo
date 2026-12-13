package com.doodok.domain.review;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/** 책은 POST /api/books로 먼저 등록한 것이어야 한다. 검증 규칙은 {@link ReviewContent}와 같다. */
public record ReviewCreateRequest(
        @NotNull(message = "책을 선택해 주세요.") Long bookId,
        @NotBlank(message = "필수 값입니다.") @Size(min = 10, max = 5000, message = "10~5,000자로 입력해 주세요.")
        String content,
        @NotNull(message = "필수 값입니다.") @Min(value = 1, message = "1~5점이어야 합니다.")
        @Max(value = 5, message = "1~5점이어야 합니다.")
        Integer rating,
        @Schema(types = {"string", "null"}, format = "date") LocalDate readDate,
        @NotNull(message = "필수 값입니다.") ReviewVisibility visibility,
        @NotNull(message = "필수 값입니다.") Boolean hasSpoiler) {

    ReviewContent toContent() {
        return new ReviewContent(content, rating, readDate, visibility, hasSpoiler);
    }
}
