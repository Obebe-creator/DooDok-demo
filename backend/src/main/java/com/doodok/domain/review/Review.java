package com.doodok.domain.review;

import com.doodok.domain.book.Book;
import com.doodok.domain.user.User;
import com.doodok.global.entity.BaseTimeEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 독후감. 삭제는 deleted_at으로 소프트 삭제한다. (판매글 첨부·추천 근거가 나중에 이 글을 가리킨다)
 * 스키마: db/migration/V9__create_reviews.sql
 */
@Entity
@Table(name = "reviews")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Review extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "book_id", nullable = false)
    private Book book;

    @Column(nullable = false, columnDefinition = "text")
    private String content;

    @Column(nullable = false)
    private short rating;

    private LocalDate readDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private ReviewVisibility visibility;

    @Column(nullable = false)
    private boolean hasSpoiler;

    private Instant deletedAt;

    public static Review create(User user, Book book, ReviewContent content) {
        Review review = new Review();
        review.user = user;
        review.book = book;
        review.update(content);
        return review;
    }

    /** 책은 바꿀 수 없다. */
    public void update(ReviewContent content) {
        this.content = content.content().strip();
        this.rating = content.rating().shortValue();
        this.readDate = content.readDate();
        this.visibility = content.visibility();
        this.hasSpoiler = content.hasSpoiler();
    }

    public void delete() {
        deletedAt = Instant.now();
    }

    public boolean isWrittenBy(Long userId) {
        return userId != null && user.getId().equals(userId);
    }

    /** 비공개 글은 작성자만 본다. */
    public boolean isVisibleTo(Long userId) {
        return visibility == ReviewVisibility.PUBLIC || isWrittenBy(userId);
    }
}
