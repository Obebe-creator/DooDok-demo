package com.doodok.domain.bookshelf;

/** 책 하나에 내가 쓴 최신 독후감 id */
public record BookReviewLink(Long bookId, Long reviewId) {
}
