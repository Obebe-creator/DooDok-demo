package com.doodok.domain.bookshelf;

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
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** 내 서재. 모두 로그인이 필요하고, 남의 항목은 없는 것으로 본다. */
@RestController
@RequestMapping("/api/users/me/bookshelf")
@RequiredArgsConstructor
@SecurityRequirement(name = "bearerAuth")
public class BookshelfController {

    private final BookshelfService bookshelfService;

    @ApiResponse(responseCode = "200", description = "칸별 최신순 (커서 페이지네이션)")
    @ApiResponse(responseCode = "400", description = "요청 검증 실패, 잘못된 커서",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @GetMapping
    public CursorResponse<BookshelfItemResponse> list(@Parameter(hidden = true) @AuthenticationPrincipal User user,
            @RequestParam BookshelfStatus status,
            @Parameter(description = "이전 응답의 nextCursor")
            @RequestParam(required = false) String cursor,
            @RequestParam(defaultValue = "20") @Min(value = 1, message = "1 이상이어야 합니다.")
            @Max(value = 50, message = "50 이하여야 합니다.") int size) {
        return bookshelfService.list(user.getId(), status, cursor, size);
    }

    @ApiResponse(responseCode = "200", description = "칸별 권수")
    @GetMapping("/counts")
    public BookshelfCountsResponse counts(@Parameter(hidden = true) @AuthenticationPrincipal User user) {
        return bookshelfService.counts(user.getId());
    }

    @ApiResponse(responseCode = "201", description = "담은 항목")
    @ApiResponse(responseCode = "400", description = "요청 검증 실패",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @ApiResponse(responseCode = "404", description = "도서 없음(BOOK_NOT_FOUND)",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @ApiResponse(responseCode = "409", description = "이미 담긴 책(BOOKSHELF_ITEM_EXISTS)",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @PostMapping
    public ResponseEntity<BookshelfItemResponse> add(@Parameter(hidden = true) @AuthenticationPrincipal User user,
            @Valid @RequestBody BookshelfAddRequest request) {
        BookshelfItemResponse added = bookshelfService.add(user.getId(), request);
        return ResponseEntity.created(URI.create("/api/users/me/bookshelf/" + added.id())).body(added);
    }

    @ApiResponse(responseCode = "200", description = "바뀐 항목. 읽은 책으로 옮기면 입고 알림은 꺼진다.")
    @ApiResponse(responseCode = "404", description = "서재에 없음(BOOKSHELF_ITEM_NOT_FOUND)",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @PatchMapping("/{itemId}")
    public BookshelfItemResponse update(@Parameter(hidden = true) @AuthenticationPrincipal User user,
            @PathVariable Long itemId, @Valid @RequestBody BookshelfUpdateRequest request) {
        return bookshelfService.update(user.getId(), itemId, request);
    }

    @ApiResponse(responseCode = "204", description = "서재에서 뺐음")
    @ApiResponse(responseCode = "404", description = "서재에 없음(BOOKSHELF_ITEM_NOT_FOUND)",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @DeleteMapping("/{itemId}")
    public ResponseEntity<Void> remove(@Parameter(hidden = true) @AuthenticationPrincipal User user,
            @PathVariable Long itemId) {
        bookshelfService.remove(user.getId(), itemId);
        return ResponseEntity.noContent().build();
    }
}
