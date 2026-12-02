package com.doodok.domain.listing;

import com.doodok.domain.user.User;
import com.doodok.global.exception.ErrorResponse;
import com.doodok.global.response.CursorResponse;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** /api/listings 밖에 있는 판매글 목록: 내 판매글, 책별 매물. 응답 항목은 GET /api/listings와 같다. */
@RestController
@RequiredArgsConstructor
public class ListingCollectionController {

    private final ListingService listingService;

    @ApiResponse(responseCode = "200", description = "내 판매글 (숨김 포함, 최신순, 커서 페이지네이션)")
    @ApiResponse(responseCode = "400", description = "요청 검증 실패, 잘못된 커서",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @GetMapping("/api/users/me/listings")
    @SecurityRequirement(name = "bearerAuth")
    public CursorResponse<ListingSummaryResponse> mine(@Parameter(hidden = true) @AuthenticationPrincipal User user,
            @Parameter(description = "판매 상태, 쉼표로 여러 개. 기본 전체 (HIDDEN 포함)")
            @RequestParam(required = false) Set<ListingStatus> status,
            @Parameter(description = "이전 응답의 nextCursor")
            @RequestParam(required = false) String cursor,
            @RequestParam(defaultValue = "20") @Min(value = 1, message = "1 이상이어야 합니다.")
            @Max(value = 50, message = "50 이하여야 합니다.") int size) {
        return listingService.searchMine(user.getId(), status, cursor, size);
    }

    @ApiResponse(responseCode = "200", description = "이 책의 판매 중 매물 (커서 페이지네이션). 없는 책이면 빈 목록")
    @ApiResponse(responseCode = "400", description = "요청 검증 실패, 잘못된 커서",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @GetMapping("/api/books/{bookId}/listings")
    public CursorResponse<ListingSummaryResponse> byBook(@PathVariable Long bookId,
            @Parameter(description = "price_asc(기본), latest, price_desc")
            @RequestParam(defaultValue = "price_asc")
            @Pattern(regexp = ListingSort.PATTERN, message = "latest, price_asc, price_desc 중 하나여야 합니다.") String sort,
            @Parameter(description = "이전 응답의 nextCursor")
            @RequestParam(required = false) String cursor,
            @RequestParam(defaultValue = "20") @Min(value = 1, message = "1 이상이어야 합니다.")
            @Max(value = 50, message = "50 이하여야 합니다.") int size) {
        return listingService.searchByBook(bookId, sort, cursor, size);
    }
}
