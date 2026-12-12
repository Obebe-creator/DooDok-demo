package com.doodok.domain.bookshelf;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BookshelfItemRepository extends JpaRepository<BookshelfItem, Long> {

    boolean existsByUserIdAndBookId(Long userId, Long bookId);

    @Query("select i from BookshelfItem i join fetch i.book where i.id = :id and i.user.id = :userId")
    Optional<BookshelfItem> findMine(@Param("id") Long id, @Param("userId") Long userId);

    /** 최신순. cursorId보다 작은 id만. 첫 페이지는 Long.MAX_VALUE를 넘긴다. */
    @Query("""
            select i from BookshelfItem i join fetch i.book
            where i.user.id = :userId and i.status = :status and i.id < :cursorId
            order by i.id desc""")
    List<BookshelfItem> findPage(@Param("userId") Long userId, @Param("status") BookshelfStatus status,
            @Param("cursorId") long cursorId, Limit limit);

    /** 판매 중(삭제 제외) 매물만 센다. 매물이 없는 책은 결과에 없다. */
    @Query("""
            select new com.doodok.domain.bookshelf.BookListingStats(l.book.id, count(l), min(l.price))
            from Listing l
            where l.book.id in :bookIds and l.status = com.doodok.domain.listing.ListingStatus.ON_SALE
              and l.deletedAt is null
            group by l.book.id""")
    List<BookListingStats> listingStats(@Param("bookIds") Collection<Long> bookIds);

    long countByUserIdAndStatus(Long userId, BookshelfStatus status);
}
