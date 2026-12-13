package com.doodok.domain.review;

import com.doodok.domain.listing.ListingQueryRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.TypedQuery;
import java.util.List;
import java.util.Locale;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

/**
 * 공개 독후감이 있는 책을 책 단위로 모아 센다.
 * shortcut: 요청마다 공개 독후감 전체를 group by 한다. 독후감이 수십만 건이 되면 책별 집계 테이블로 옮긴다.
 */
@Repository
@RequiredArgsConstructor
public class ReviewQueryRepository {

    private static final String FROM = """
             from Review r join r.book b
            where r.visibility = com.doodok.domain.review.ReviewVisibility.PUBLIC and r.deletedAt is null""";
    private static final String QUERY = " and (lower(b.title) like :query escape '\\' or lower(b.author) like :query escape '\\')";

    private final EntityManager entityManager;

    /** 책 한 권의 집계 */
    public record BookStats(Long bookId, Long reviewCount, Double averageRating, Long latestQuoteId) {
    }

    /** query가 null이면 모든 책. 정렬 마지막 기준은 최근 독후감 id라 순서가 항상 정해진다. */
    public List<BookStats> findBookStats(String query, ReviewBookSort sort, int offset, int limit) {
        String order = switch (sort) {
            case LATEST -> "max(r.id) desc";
            case COUNT -> "count(r) desc, max(r.id) desc";
            case RATING -> "avg(r.rating) desc, count(r) desc, max(r.id) desc";
        };
        TypedQuery<BookStats> typed = entityManager.createQuery("""
                select new com.doodok.domain.review.ReviewQueryRepository$BookStats(
                    b.id, count(r), avg(r.rating), max(case when r.hasSpoiler = false then r.id end))"""
                + FROM + (query == null ? "" : QUERY) + " group by b.id order by " + order, BookStats.class);
        bind(typed, query);
        return typed.setFirstResult(offset).setMaxResults(limit).getResultList();
    }

    public long countBooks(String query) {
        TypedQuery<Long> typed = entityManager.createQuery(
                "select count(distinct b.id)" + FROM + (query == null ? "" : QUERY), Long.class);
        bind(typed, query);
        return typed.getSingleResult();
    }

    private static void bind(TypedQuery<?> typed, String query) {
        if (query != null) {
            typed.setParameter("query", "%" + ListingQueryRepository.escapeLike(query.toLowerCase(Locale.ROOT)) + "%");
        }
    }
}
