package com.doodok.domain.review;

import com.doodok.domain.user.User;
import com.doodok.global.exception.ErrorResponse;
import com.doodok.global.response.CursorResponse;
import com.doodok.global.response.PageResponse;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.net.URI;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** 독후감. 상세와 책별 공개 목록은 로그인 없이 본다. (docs/06-api-spec.md 3-4) */
@RestController
@RequiredArgsConstructor
public class ReviewController {

    private final ReviewService reviewService;

    @ApiResponse(responseCode = "201", description = "작성한 독후감. 그 책은 내 서재의 읽은 책이 된다.")
    @ApiResponse(responseCode = "400", description = "요청 검증 실패, 미래의 읽은 날짜",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @ApiResponse(responseCode = "404", description = "도서 없음(BOOK_NOT_FOUND)",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @PostMapping("/api/reviews")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<ReviewResponse> create(@Parameter(hidden = true) @AuthenticationPrincipal User user,
            @Valid @RequestBody ReviewCreateRequest request) {
        ReviewResponse created = reviewService.create(user.getId(), request);
        return ResponseEntity.created(URI.create("/api/reviews/" + created.id())).body(created);
    }

    @ApiResponse(responseCode = "200", description = "독후감 상세. 로그인했으면 isMine이 채워진다.")
    @ApiResponse(responseCode = "404", description = "없음 (삭제, 남의 비공개 글 포함)",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @GetMapping("/api/reviews/{reviewId}")
    public ReviewResponse get(@Parameter(hidden = true) @AuthenticationPrincipal User user,
            @PathVariable Long reviewId) {
        return reviewService.get(reviewId, user == null ? null : user.getId());
    }

    @ApiResponse(responseCode = "200", description = "수정한 독후감")
    @ApiResponse(responseCode = "400", description = "요청 검증 실패, 미래의 읽은 날짜",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @ApiResponse(responseCode = "403", description = "작성자가 아님",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @ApiResponse(responseCode = "404", description = "없음",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @PatchMapping("/api/reviews/{reviewId}")
    @SecurityRequirement(name = "bearerAuth")
    public ReviewResponse update(@Parameter(hidden = true) @AuthenticationPrincipal User user,
            @PathVariable Long reviewId, @Valid @RequestBody ReviewContent request) {
        return reviewService.update(reviewId, user.getId(), request);
    }

    @ApiResponse(responseCode = "204", description = "삭제함")
    @ApiResponse(responseCode = "403", description = "작성자가 아님",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @ApiResponse(responseCode = "404", description = "없음",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @DeleteMapping("/api/reviews/{reviewId}")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<Void> delete(@Parameter(hidden = true) @AuthenticationPrincipal User user,
            @PathVariable Long reviewId) {
        reviewService.delete(reviewId, user.getId());
        return ResponseEntity.noContent().build();
    }

    @ApiResponse(responseCode = "200", description = "내 독후감 최신순 (비공개 포함, 커서 페이지네이션)")
    @ApiResponse(responseCode = "400", description = "요청 검증 실패, 잘못된 커서",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @GetMapping("/api/users/me/reviews")
    @SecurityRequirement(name = "bearerAuth")
    public CursorResponse<ReviewResponse> listMine(@Parameter(hidden = true) @AuthenticationPrincipal User user,
            @Parameter(description = "이 책의 내 독후감만") @RequestParam(required = false) Long bookId,
            @Parameter(description = "이전 응답의 nextCursor") @RequestParam(required = false) String cursor,
            @RequestParam(defaultValue = "20") @Min(value = 1, message = "1 이상이어야 합니다.")
            @Max(value = 50, message = "50 이하여야 합니다.") int size) {
        return reviewService.listMine(user.getId(), bookId, cursor, size);
    }

    @ApiResponse(responseCode = "200", description = "이 책의 공개 독후감 최신순. 스포일러 글은 content가 null")
    @ApiResponse(responseCode = "400", description = "요청 검증 실패, 잘못된 커서",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @GetMapping("/api/books/{bookId}/reviews")
    public CursorResponse<ReviewResponse> listByBook(@Parameter(hidden = true) @AuthenticationPrincipal User user,
            @PathVariable Long bookId,
            @Parameter(description = "이전 응답의 nextCursor") @RequestParam(required = false) String cursor,
            @RequestParam(defaultValue = "20") @Min(value = 1, message = "1 이상이어야 합니다.")
            @Max(value = 50, message = "50 이하여야 합니다.") int size) {
        return reviewService.listPublicByBook(bookId, user == null ? null : user.getId(), cursor, size);
    }

    @ApiResponse(responseCode = "200", description = "공개 독후감이 있는 책 (페이지 번호). 최근 한 줄은 스포일러 없는 최근 독후감")
    @ApiResponse(responseCode = "400", description = "요청 검증 실패",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @GetMapping("/api/reviews/books")
    public PageResponse<ReviewBookSummary> listBooks(
            @Parameter(description = "책 제목·저자 검색어") @RequestParam(required = false)
            @Size(max = 100, message = "100자 이하여야 합니다.") String query,
            @Parameter(description = "latest(최근 독후감순), count(독후감 많은순), rating(별점 높은순)")
            @RequestParam(defaultValue = "latest")
            @Pattern(regexp = ReviewBookSort.PATTERN, message = "latest, count, rating 중 하나여야 합니다.") String sort,
            @Parameter(description = "1부터") @RequestParam(defaultValue = "1") @Min(value = 1, message = "1 이상이어야 합니다.")
            @Max(value = 1000, message = "1000 이하여야 합니다.") int page,
            @RequestParam(defaultValue = "20") @Min(value = 1, message = "1 이상이어야 합니다.")
            @Max(value = 50, message = "50 이하여야 합니다.") int size) {
        return reviewService.listBooks(query, ReviewBookSort.from(sort), page, size);
    }
}
