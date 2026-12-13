package com.doodok.domain.review;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/** 독후감 내용. 수정(PATCH) 본문이고, 작성 요청도 같은 규칙을 쓴다. 읽은 날짜가 미래인지는 서비스에서 한국 날짜로 검사한다. */
public record ReviewContent(
        @NotBlank(message = "필수 값입니다.") @Size(min = 10, max = 5000, message = "10~5,000자로 입력해 주세요.")
        String content,
        @NotNull(message = "필수 값입니다.") @Min(value = 1, message = "1~5점이어야 합니다.")
        @Max(value = 5, message = "1~5점이어야 합니다.")
        Integer rating,
        @Schema(types = {"string", "null"}, format = "date") LocalDate readDate,
        @NotNull(message = "필수 값입니다.") ReviewVisibility visibility,
        @NotNull(message = "필수 값입니다.") Boolean hasSpoiler) {
}
