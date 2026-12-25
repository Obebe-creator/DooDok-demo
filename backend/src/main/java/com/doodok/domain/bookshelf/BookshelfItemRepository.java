package com.doodok.domain.bookshelf;

import jakarta.persistence.LockModeType;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BookshelfItemRepository extends JpaRepository<BookshelfItem, Long> {

    boolean existsByUserIdAndBookId(Long userId, Long bookId);

    /**
     * 바꾸거나 뺄 항목을 행 잠금으로 가져온다. 동시에 PATCH하면 뒤 요청이 앞 요청의 결과를 보고 바꾼다.
     * 책은 지연 로딩한다. join fetch하면 books 행까지 잠긴다.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select i from BookshelfItem i where i.id = :id and i.user.id = :userId")
    Optional<BookshelfItem> findMineForUpdate(@Param("id") Long id, @Param("userId") Long userId);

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

    /** 책마다 내가 쓴 최신 독후감(삭제 제외). 독후감이 없는 책은 결과에 없다. */
    @Query("""
            select new com.doodok.domain.bookshelf.BookReviewLink(r.book.id, max(r.id))
            from Review r
            where r.user.id = :userId and r.book.id in :bookIds and r.deletedAt is null
            group by r.book.id""")
    List<BookReviewLink> myLatestReviews(@Param("userId") Long userId, @Param("bookIds") Collection<Long> bookIds);

    /**
     * 독후감을 쓴 책을 읽은 책으로 둔다. 없으면 담고, 읽고 싶은 책이면 옮긴다.
     * 한 문장(upsert)이라 같은 책 독후감을 동시에 써도 유니크 제약에 걸리지 않는다.
     */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query(nativeQuery = true, value = """
            INSERT INTO bookshelf_items (user_id, book_id, status, created_at, updated_at)
            VALUES (:userId, :bookId, 'READ', now(), now())
            ON CONFLICT (user_id, book_id) DO UPDATE SET status = 'READ', updated_at = now()
            WHERE bookshelf_items.status <> 'READ'""")
    void markRead(@Param("userId") Long userId, @Param("bookId") Long bookId);

    /** 두 칸을 한 쿼리로 센다. 따로 세면 그 사이 칸을 옮긴 항목이 양쪽에 잡힐 수 있다. */
    @Query("""
            select new com.doodok.domain.bookshelf.BookshelfCountsResponse(
                coalesce(sum(case when i.status = com.doodok.domain.bookshelf.BookshelfStatus.WANT_TO_READ then 1 else 0 end), 0),
                coalesce(sum(case when i.status = com.doodok.domain.bookshelf.BookshelfStatus.READ then 1 else 0 end), 0))
            from BookshelfItem i where i.user.id = :userId""")
    BookshelfCountsResponse counts(@Param("userId") Long userId);
}
