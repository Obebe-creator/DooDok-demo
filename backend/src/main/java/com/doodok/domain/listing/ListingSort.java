package com.doodok.domain.listing;

import java.util.Arrays;

/** 목록 정렬. 쿼리 파라미터 값은 latest, price_asc, price_desc */
public enum ListingSort {
    LATEST("latest"), PRICE_ASC("price_asc"), PRICE_DESC("price_desc");

    /** 컨트롤러 검증용 정규식 */
    public static final String PATTERN = "latest|price_asc|price_desc";

    private final String value;

    ListingSort(String value) {
        this.value = value;
    }

    public static ListingSort from(String value) {
        return Arrays.stream(values())
                .filter(sort -> sort.value.equals(value))
                .findFirst()
                .orElse(LATEST);
    }

    /** 가격순은 가격이 같은 판매글이 많아 커서를 "가격_id"로, 최신순은 id로 만든다. */
    public boolean byPrice() {
        return this != LATEST;
    }
}
