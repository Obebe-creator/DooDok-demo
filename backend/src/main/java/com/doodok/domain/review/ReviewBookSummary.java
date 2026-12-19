package com.doodok.domain.review;

import com.doodok.domain.review.ReviewResponse.ReviewBook;
import io.swagger.v3.oas.annotations.media.Schema;

/**
 * 독후감 둘러보기의 책 한 권: 공개 독후감 수, 평균 별점(소수 첫째 자리), 스포일러 없는 최근 독후감 앞부분.
 * 공개 독후감이 모두 스포일러 글이면 latestExcerpt는 null이다.
 */
public record ReviewBookSummary(
        ReviewBook book,
        long reviewCount,
        double averageRating,
        @Schema(types = {"integer", "null"}, format = "int64") Long latestReviewId,
        @Schema(types = {"string", "null"}) String latestExcerpt) {

    /** 카드에서 두 줄만 보여 주므로 앞부분만 보낸다. */
    static final int EXCERPT_LENGTH = 120;

    static String excerpt(String content) {
        String flat = content.strip().replaceAll("\\s+", " ");
        // 코드 포인트 기준으로 잘라 이모지(surrogate 쌍)가 반쪽만 남지 않게 한다.
        return flat.codePointCount(0, flat.length()) <= EXCERPT_LENGTH
                ? flat : flat.substring(0, flat.offsetByCodePoints(0, EXCERPT_LENGTH));
    }
}
