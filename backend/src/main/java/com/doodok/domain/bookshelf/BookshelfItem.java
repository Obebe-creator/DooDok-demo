package com.doodok.domain.bookshelf;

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
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 내 서재에 담은 책. (user_id, book_id) 유니크라 한 책은 한 번만 담긴다.
 * 스키마: db/migration/V7__create_bookshelf_items.sql
 */
@Entity
@Table(name = "bookshelf_items")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class BookshelfItem extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "book_id", nullable = false)
    private Book book;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 15)
    private BookshelfStatus status;

    public static BookshelfItem create(User user, Book book, BookshelfStatus status) {
        BookshelfItem item = new BookshelfItem();
        item.user = user;
        item.book = book;
        item.status = status;
        return item;
    }

    public void move(BookshelfStatus status) {
        this.status = status;
    }
}
