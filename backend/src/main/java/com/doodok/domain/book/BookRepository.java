package com.doodok.domain.book;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BookRepository extends JpaRepository<Book, Long> {

    Optional<Book> findByIsbn13(String isbn13);

    /** 공개(삭제 제외) 독후감, 판매 중(삭제 제외) 매물만 센다. 없는 책이면 빈 값 */
    @Query("""
            select new com.doodok.domain.book.BookStatsResponse(
                (select count(r) from Review r where r.book = b
                    and r.visibility = com.doodok.domain.review.ReviewVisibility.PUBLIC and r.deletedAt is null),
                (select avg(r.rating) from Review r where r.book = b
                    and r.visibility = com.doodok.domain.review.ReviewVisibility.PUBLIC and r.deletedAt is null),
                (select count(l) from Listing l where l.book = b
                    and l.status = com.doodok.domain.listing.ListingStatus.ON_SALE and l.deletedAt is null),
                (select min(l.price) from Listing l where l.book = b
                    and l.status = com.doodok.domain.listing.ListingStatus.ON_SALE and l.deletedAt is null))
            from Book b where b.id = :bookId""")
    Optional<BookStatsResponse> findStats(@Param("bookId") Long bookId);
}
