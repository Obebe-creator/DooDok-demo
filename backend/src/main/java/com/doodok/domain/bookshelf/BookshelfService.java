package com.doodok.domain.bookshelf;

import com.doodok.domain.book.Book;
import com.doodok.domain.book.BookErrorCode;
import com.doodok.domain.book.BookRepository;
import com.doodok.domain.user.UserRepository;
import com.doodok.global.exception.BusinessException;
import com.doodok.global.exception.CommonErrorCode;
import com.doodok.global.response.CursorResponse;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Limit;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class BookshelfService {

    private final BookshelfItemRepository bookshelfItemRepository;
    private final BookRepository bookRepository;
    private final UserRepository userRepository;

    /** 칸별 최신순. 커서는 마지막 항목의 id */
    public CursorResponse<BookshelfItemResponse> list(Long userId, BookshelfStatus status, String cursorValue,
            int size) {
        List<BookshelfItem> items = bookshelfItemRepository.findPage(userId, status, parseCursor(cursorValue),
                Limit.of(size + 1));
        return CursorResponse.fromFetched(toResponses(userId, items), size, last -> String.valueOf(last.id()));
    }

    public BookshelfCountsResponse counts(Long userId) {
        return bookshelfItemRepository.counts(userId);
    }

    @Transactional
    public BookshelfItemResponse add(Long userId, BookshelfAddRequest request) {
        Book book = bookRepository.findById(request.bookId())
                .orElseThrow(() -> new BusinessException(BookErrorCode.BOOK_NOT_FOUND));
        if (bookshelfItemRepository.existsByUserIdAndBookId(userId, book.getId())) {
            throw new BusinessException(BookshelfErrorCode.BOOKSHELF_ITEM_EXISTS);
        }
        BookshelfItem item = BookshelfItem.create(userRepository.getReferenceById(userId), book, request.status());
        try {
            // 같은 책을 동시에 담으면 위 확인을 둘 다 통과한다. 유니크 제약에 걸린 쪽을 409로 돌려준다.
            bookshelfItemRepository.saveAndFlush(item);
        } catch (DataIntegrityViolationException e) {
            throw new BusinessException(BookshelfErrorCode.BOOKSHELF_ITEM_EXISTS);
        }
        return toResponse(userId, item);
    }

    @Transactional
    public BookshelfItemResponse update(Long userId, Long itemId, BookshelfUpdateRequest request) {
        BookshelfItem item = findMine(userId, itemId);
        item.move(request.status());
        return toResponse(userId, item);
    }

    @Transactional
    public void remove(Long userId, Long itemId) {
        bookshelfItemRepository.delete(findMine(userId, itemId));
    }

    /** 남의 항목도 없는 것으로 본다. */
    private BookshelfItem findMine(Long userId, Long itemId) {
        return bookshelfItemRepository.findMineForUpdate(itemId, userId)
                .orElseThrow(() -> new BusinessException(BookshelfErrorCode.BOOKSHELF_ITEM_NOT_FOUND));
    }

    private BookshelfItemResponse toResponse(Long userId, BookshelfItem item) {
        return toResponses(userId, List.of(item)).get(0);
    }

    /** 매물 통계와 내 최신 독후감을 책 id로 한 번에 모아 붙인다. */
    private List<BookshelfItemResponse> toResponses(Long userId, List<BookshelfItem> items) {
        if (items.isEmpty()) {
            return List.of();
        }
        List<Long> bookIds = items.stream().map(item -> item.getBook().getId()).toList();
        Map<Long, BookListingStats> stats = bookshelfItemRepository.listingStats(bookIds).stream()
                .collect(Collectors.toMap(BookListingStats::bookId, Function.identity()));
        Map<Long, Long> reviews = bookshelfItemRepository.myLatestReviews(userId, bookIds).stream()
                .collect(Collectors.toMap(BookReviewLink::bookId, BookReviewLink::reviewId));
        return items.stream().map(item -> {
            Long bookId = item.getBook().getId();
            return BookshelfItemResponse.of(item, stats.getOrDefault(bookId, BookListingStats.none(bookId)),
                    reviews.get(bookId));
        }).toList();
    }

    private static long parseCursor(String value) {
        if (value == null || value.isBlank()) {
            return Long.MAX_VALUE;
        }
        try {
            return Long.parseLong(value);
        } catch (NumberFormatException e) {
            throw new BusinessException(CommonErrorCode.INVALID_INPUT, "커서 값이 올바르지 않습니다.");
        }
    }
}
