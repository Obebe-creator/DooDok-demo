package com.doodok.domain.review;

import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReviewRepository extends JpaRepository<Review, Long> {

    /** 집계 이후 공개 범위나 스포일러 표시가 바뀔 수 있어 본문 조회 시 다시 확인한다. */
    @Query("""
            select r from Review r
            where r.id in :ids and r.visibility = com.doodok.domain.review.ReviewVisibility.PUBLIC
              and r.deletedAt is null and r.hasSpoiler = false""")
    List<Review> findQuotableByIds(@Param("ids") List<Long> ids);

    @Query("select r from Review r join fetch r.book join fetch r.user where r.id = :id and r.deletedAt is null")
    Optional<Review> findDetailById(@Param("id") Long id);

    /** 내 독후감 최신순. bookId가 null이면 모든 책. cursorId보다 작은 id만, 첫 페이지는 Long.MAX_VALUE */
    @Query("""
            select r from Review r join fetch r.book join fetch r.user
            where r.user.id = :userId and (:bookId is null or r.book.id = :bookId)
              and r.deletedAt is null and r.id < :cursorId
            order by r.id desc""")
    List<Review> findMine(@Param("userId") Long userId, @Param("bookId") Long bookId,
            @Param("cursorId") long cursorId, Limit limit);

    /** 이 책의 공개 독후감 최신순 */
    @Query("""
            select r from Review r join fetch r.book join fetch r.user
            where r.book.id = :bookId and r.visibility = com.doodok.domain.review.ReviewVisibility.PUBLIC
              and r.deletedAt is null and r.id < :cursorId
            order by r.id desc""")
    List<Review> findPublicByBook(@Param("bookId") Long bookId, @Param("cursorId") long cursorId, Limit limit);
}
