package com.doodok.global.response;

import java.util.List;

/**
 * 페이지 번호 목록 응답. 화면이 페이지 번호를 보여 주는 목록에 쓴다. (docs/06-api-spec.md 1. 공통 규칙 - 목록 응답)
 *
 * <pre>
 * { "items": [...], "page": 1, "size": 20, "totalElements": 45, "totalPages": 3 }
 * </pre>
 * page는 1부터 센다. 마지막 페이지보다 큰 page는 빈 items를 돌려준다.
 */
public record PageResponse<T>(List<T> items, int page, int size, long totalElements, int totalPages) {

    public static <T> PageResponse<T> of(List<T> items, int page, int size, long totalElements) {
        return new PageResponse<>(List.copyOf(items), page, size, totalElements, (int) ((totalElements + size - 1) / size));
    }
}
