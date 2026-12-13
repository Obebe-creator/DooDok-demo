package com.doodok.domain.review;

import java.util.Arrays;

/** 독후감 둘러보기 정렬. 쿼리 파라미터 값은 latest, count, rating */
public enum ReviewBookSort {
    /** 최근에 독후감이 달린 책 */
    LATEST("latest"),
    /** 공개 독후감이 많은 책 */
    COUNT("count"),
    /** 평균 별점이 높은 책. 같으면 독후감이 많은 책 */
    RATING("rating");

    /** 컨트롤러 검증용 정규식 */
    public static final String PATTERN = "latest|count|rating";

    private final String value;

    ReviewBookSort(String value) {
        this.value = value;
    }

    public static ReviewBookSort from(String value) {
        return Arrays.stream(values()).filter(sort -> sort.value.equals(value)).findFirst().orElse(LATEST);
    }
}
