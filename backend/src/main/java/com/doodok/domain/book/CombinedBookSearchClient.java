package com.doodok.domain.book;

import com.doodok.global.exception.BusinessException;
import java.util.Optional;

/**
 * 검색은 카카오로, 등록할 책 정보는 국립중앙도서관을 기본으로 하고 빈 항목만 카카오로 채운다.
 * 국립중앙도서관 서명 검색은 관련도 정렬이 없어 원하는 책이 뒤 페이지로 밀리고, 표지·책소개가 대부분 비어 있다.
 */
class CombinedBookSearchClient implements BookSearchClient {

    private final BookSearchClient nlk;
    private final BookSearchClient kakao;

    CombinedBookSearchClient(BookSearchClient nlk, BookSearchClient kakao) {
        this.nlk = nlk;
        this.kakao = kakao;
    }

    @Override
    public Page search(String query, int page) {
        return kakao.search(query, page);
    }

    /** 한쪽이 실패하거나 책이 없으면 다른 쪽 결과를 쓴다. 둘 다 실패해 결과가 없을 때만 오류를 던진다. */
    @Override
    public Optional<ExternalBook> findByIsbn13(String isbn13) {
        BusinessException failure = null;
        ExternalBook n = null;
        ExternalBook k = null;
        try {
            n = nlk.findByIsbn13(isbn13).orElse(null);
        } catch (BusinessException e) {
            failure = e;
        }
        try {
            k = kakao.findByIsbn13(isbn13).orElse(null);
        } catch (BusinessException e) {
            failure = e;
        }
        if (n == null && k == null && failure != null) {
            throw failure;
        }
        if (n == null || k == null) {
            return Optional.ofNullable(n != null ? n : k);
        }
        return Optional.of(new ExternalBook(n.isbn13(), n.title(), or(n.author(), k.author()),
                or(n.publisher(), k.publisher()), or(n.publishedDate(), k.publishedDate()),
                or(n.listPrice(), k.listPrice()), or(n.coverImageUrl(), k.coverImageUrl()),
                or(n.description(), k.description()), n.category()));
    }

    private static <T> T or(T first, T second) {
        return first != null ? first : second;
    }
}
