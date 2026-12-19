package com.doodok.domain.review;

import com.doodok.domain.book.Book;
import com.doodok.domain.book.BookErrorCode;
import com.doodok.domain.book.BookRepository;
import com.doodok.domain.bookshelf.BookshelfItemRepository;
import com.doodok.domain.user.UserRepository;
import com.doodok.global.exception.BusinessException;
import com.doodok.global.exception.CommonErrorCode;
import com.doodok.global.response.CursorResponse;
import com.doodok.global.response.PageResponse;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.function.BiFunction;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Limit;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ReviewService {

    /** 읽은 날짜가 미래인지는 서비스 사용자 기준(한국) 날짜로 본다. 서버 시간대(UTC)로 보면 새벽에 쓴 오늘 날짜가 거절된다. */
    private static final ZoneId SERVICE_ZONE = ZoneId.of("Asia/Seoul");

    private final ReviewRepository reviewRepository;
    private final BookRepository bookRepository;
    private final UserRepository userRepository;
    private final BookshelfItemRepository bookshelfItemRepository;
    private final ReviewQueryRepository reviewQueryRepository;

    /** 작성하면 그 책을 내 서재의 읽은 책으로 둔다. */
    @Transactional
    public ReviewResponse create(Long userId, ReviewCreateRequest request) {
        Book book = bookRepository.findById(request.bookId())
                .orElseThrow(() -> new BusinessException(BookErrorCode.BOOK_NOT_FOUND));
        ReviewContent content = validated(request.toContent());
        Review review = reviewRepository.save(Review.create(userRepository.getReferenceById(userId), book, content));
        reviewRepository.flush();
        bookshelfItemRepository.markRead(userId, book.getId());
        // markRead가 영속성 컨텍스트를 비우므로 응답은 다시 읽어 만든다.
        return ReviewResponse.of(findVisible(review.getId(), userId), userId);
    }

    /** 삭제됐거나 남의 비공개 글이면 없는 것으로 본다. viewerId는 로그인하지 않았으면 null */
    public ReviewResponse get(Long reviewId, Long viewerId) {
        return ReviewResponse.of(findVisible(reviewId, viewerId), viewerId);
    }

    @Transactional
    public ReviewResponse update(Long reviewId, Long userId, ReviewContent content) {
        Review review = findMine(reviewId, userId);
        review.update(validated(content));
        return ReviewResponse.of(review, userId);
    }

    @Transactional
    public void delete(Long reviewId, Long userId) {
        findMine(reviewId, userId).delete();
    }

    /** 내 독후감 최신순. bookId를 주면 그 책만 */
    public CursorResponse<ReviewResponse> listMine(Long userId, Long bookId, String cursor, int size) {
        return page(reviewRepository.findMine(userId, bookId, parseCursor(cursor), Limit.of(size + 1)), size,
                userId, ReviewResponse::of);
    }

    /** 이 책의 공개 독후감 최신순. 스포일러 글은 본문을 빼고 준다. 없는 책이면 빈 목록 */
    public CursorResponse<ReviewResponse> listPublicByBook(Long bookId, Long viewerId, String cursor, int size) {
        return page(reviewRepository.findPublicByBook(bookId, parseCursor(cursor), Limit.of(size + 1)), size,
                viewerId, ReviewResponse::withoutSpoiler);
    }

    /** 공개 독후감이 있는 책. query는 책 제목·저자에서 찾는다. page는 1부터 */
    public PageResponse<ReviewBookSummary> listBooks(String query, ReviewBookSort sort, int page, int size) {
        String keyword = query == null || query.isBlank() ? null : query.strip();
        long total = reviewQueryRepository.countBooks(keyword);
        int offset = (page - 1) * size;
        if (offset >= total) {
            return PageResponse.of(List.of(), page, size, total);
        }
        List<ReviewQueryRepository.BookStats> stats = reviewQueryRepository.findBookStats(keyword, sort, offset, size);
        Map<Long, Book> books = bookRepository.findAllById(stats.stream().map(ReviewQueryRepository.BookStats::bookId).toList())
                .stream().collect(Collectors.toMap(Book::getId, Function.identity()));
        List<Long> quoteIds = stats.stream().map(ReviewQueryRepository.BookStats::latestQuoteId)
                .filter(id -> id != null).toList();
        Map<Long, Review> quotes = quoteIds.isEmpty() ? Map.of() : reviewRepository.findQuotableByIds(quoteIds)
                .stream().collect(Collectors.toMap(Review::getId, Function.identity()));
        List<ReviewBookSummary> items = stats.stream().map(stat -> {
            Review quote = stat.latestQuoteId() == null ? null : quotes.get(stat.latestQuoteId());
            return new ReviewBookSummary(
                    ReviewResponse.ReviewBook.from(books.get(stat.bookId())), stat.reviewCount(),
                    Math.round(stat.averageRating() * 10) / 10.0, quote == null ? null : quote.getId(),
                    quote == null ? null : ReviewBookSummary.excerpt(quote.getContent()));
        }).toList();
        return PageResponse.of(items, page, size, total);
    }

    private static CursorResponse<ReviewResponse> page(List<Review> reviews, int size, Long viewerId,
            BiFunction<Review, Long, ReviewResponse> toResponse) {
        List<ReviewResponse> items = reviews.stream().map(review -> toResponse.apply(review, viewerId)).toList();
        return CursorResponse.fromFetched(items, size, last -> String.valueOf(last.id()));
    }

    private Review findVisible(Long reviewId, Long viewerId) {
        return reviewRepository.findDetailById(reviewId)
                .filter(review -> review.isVisibleTo(viewerId))
                .orElseThrow(() -> new BusinessException(ReviewErrorCode.REVIEW_NOT_FOUND));
    }

    /** 남의 비공개 글은 상세처럼 404, 보이는 남의 글이면 403 */
    private Review findMine(Long reviewId, Long userId) {
        Review review = findVisible(reviewId, userId);
        if (!review.isWrittenBy(userId)) {
            throw new BusinessException(CommonErrorCode.FORBIDDEN);
        }
        return review;
    }

    private static ReviewContent validated(ReviewContent content) {
        // @Size는 공백을 지우기 전 길이를 보므로, 저장될 길이(strip 후)로 최소 글자 수를 다시 본다.
        if (content.content().strip().length() < 10) {
            throw new BusinessException(CommonErrorCode.INVALID_INPUT, "10~5,000자로 입력해 주세요.");
        }
        if (content.readDate() != null && content.readDate().isAfter(LocalDate.now(SERVICE_ZONE))) {
            throw new BusinessException(CommonErrorCode.INVALID_INPUT, "읽은 날짜는 오늘 이후일 수 없습니다.");
        }
        return content;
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
