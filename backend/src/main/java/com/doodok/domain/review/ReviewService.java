package com.doodok.domain.review;

import com.doodok.domain.book.Book;
import com.doodok.domain.book.BookErrorCode;
import com.doodok.domain.book.BookRepository;
import com.doodok.domain.bookshelf.BookshelfItemRepository;
import com.doodok.domain.user.UserRepository;
import com.doodok.global.exception.BusinessException;
import com.doodok.global.exception.CommonErrorCode;
import com.doodok.global.response.CursorResponse;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.function.BiFunction;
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
