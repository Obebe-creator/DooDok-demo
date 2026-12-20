package com.doodok.domain.listing;

import com.doodok.domain.user.User;
import com.doodok.global.exception.ErrorResponse;
import com.doodok.global.response.CursorResponse;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.net.URI;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** 판매글. 목록·상세는 로그인 없이 볼 수 있고, 등록은 로그인한 회원만, 수정·삭제·숨김은 판매자만 할 수 있다. */
@RestController
@RequestMapping("/api/listings")
@RequiredArgsConstructor
public class ListingController {

    private final ListingService listingService;

    @ApiResponse(responseCode = "201", description = "등록한 판매글 상세")
    @ApiResponse(responseCode = "400", description = "요청 검증 실패, 거래 방법 조합 오류(INVALID_TRADE_OPTION)",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @ApiResponse(responseCode = "404", description = "도서 없음",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @PostMapping
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<ListingDetailResponse> create(@Parameter(hidden = true) @AuthenticationPrincipal User user,
            @Valid @RequestBody ListingCreateRequest request) {
        ListingDetailResponse created = listingService.create(user.getId(), request);
        return ResponseEntity.created(URI.create("/api/listings/" + created.id())).body(created);
    }

    @ApiResponse(responseCode = "200", description = "판매글 상세. 로그인했으면 isMine이 채워진다.")
    @ApiResponse(responseCode = "404", description = "판매글 없음 (삭제, 남의 숨김 판매글 포함)",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @GetMapping("/{listingId}")
    public ListingDetailResponse get(@Parameter(hidden = true) @AuthenticationPrincipal User user,
            @PathVariable Long listingId) {
        return listingService.get(listingId, user == null ? null : user.getId());
    }

    @ApiResponse(responseCode = "200", description = "수정한 판매글 상세")
    @ApiResponse(responseCode = "400", description = "요청 검증 실패, 거래 방법 조합 오류(INVALID_TRADE_OPTION)",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @ApiResponse(responseCode = "403", description = "판매자가 아님",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @ApiResponse(responseCode = "404", description = "판매글 없음",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @ApiResponse(responseCode = "409", description = "판매 중이 아님(LISTING_NOT_EDITABLE)",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @PatchMapping("/{listingId}")
    @SecurityRequirement(name = "bearerAuth")
    public ListingDetailResponse update(@Parameter(hidden = true) @AuthenticationPrincipal User user,
            @PathVariable Long listingId, @Valid @RequestBody ListingUpdateRequest request) {
        return listingService.update(listingId, user.getId(), request);
    }

    @ApiResponse(responseCode = "204", description = "삭제됨 (소프트 삭제)")
    @ApiResponse(responseCode = "403", description = "판매자가 아님",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @ApiResponse(responseCode = "404", description = "판매글 없음",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @ApiResponse(responseCode = "409", description = "예약 중(LISTING_RESERVED)",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @DeleteMapping("/{listingId}")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<Void> delete(@Parameter(hidden = true) @AuthenticationPrincipal User user,
            @PathVariable Long listingId) {
        listingService.delete(listingId, user.getId());
        return ResponseEntity.noContent().build();
    }

    @ApiResponse(responseCode = "200", description = "바뀐 판매글 상세. ON_SALE ↔ HIDDEN만 바꾼다.")
    @ApiResponse(responseCode = "403", description = "판매자가 아님",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @ApiResponse(responseCode = "404", description = "판매글 없음",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @ApiResponse(responseCode = "409", description = "예약 중·판매 완료(LISTING_NOT_EDITABLE)",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @PatchMapping("/{listingId}/visibility")
    @SecurityRequirement(name = "bearerAuth")
    public ListingDetailResponse changeVisibility(@Parameter(hidden = true) @AuthenticationPrincipal User user,
            @PathVariable Long listingId, @Valid @RequestBody ListingVisibilityRequest request) {
        return listingService.changeVisibility(listingId, user.getId(), request.hidden());
    }

    @ApiResponse(responseCode = "200", description = "판매글 목록 (커서 페이지네이션)")
    @ApiResponse(responseCode = "400", description = "요청 검증 실패, 잘못된 커서",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @GetMapping
    public CursorResponse<ListingSummaryResponse> search(
            @Parameter(description = "판매글 제목, 책 제목·저자 검색")
            @RequestParam(required = false) @Size(max = 100, message = "100자 이하로 입력해 주세요.") String query,
            @Parameter(description = "판매 상태, 쉼표로 여러 개. 기본 ON_SALE (HIDDEN 불가)")
            @RequestParam(required = false) Set<ListingStatus> status,
            @Parameter(description = "상태 등급, 쉼표로 여러 개")
            @RequestParam(required = false) Set<ConditionGrade> condition,
            @Parameter(description = "DIRECT·DELIVERY는 둘 다 가능한(BOTH) 판매글도 포함")
            @RequestParam(required = false) TradeMethod tradeMethod,
            @RequestParam(required = false) @PositiveOrZero(message = "0 이상이어야 합니다.") Integer minPrice,
            @RequestParam(required = false) @PositiveOrZero(message = "0 이상이어야 합니다.") Integer maxPrice,
            @Parameter(description = "이 책의 판매글만")
            @RequestParam(required = false) Long bookId,
            @Parameter(description = "latest(기본), price_asc, price_desc")
            @RequestParam(defaultValue = "latest")
            @Pattern(regexp = ListingSort.PATTERN, message = "latest, price_asc, price_desc 중 하나여야 합니다.") String sort,
            @Parameter(description = "이전 응답의 nextCursor")
            @RequestParam(required = false) String cursor,
            @RequestParam(defaultValue = "20") @Min(value = 1, message = "1 이상이어야 합니다.")
            @Max(value = 50, message = "50 이하여야 합니다.") int size) {
        return listingService.search(query, status, condition, tradeMethod, minPrice, maxPrice, bookId, sort,
                cursor, size);
    }
}
