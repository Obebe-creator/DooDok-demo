package com.doodok.global.util;

public final class LikeUtils {
    private LikeUtils() {}

    /** 검색어의 %, _ 를 와일드카드가 아닌 글자로 찾는다. */
    public static String escape(String value) {
        return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}
