package com.doodok.domain.listing;

import jakarta.persistence.EntityManager;
import jakarta.persistence.TypedQuery;
import java.util.Collection;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

/**
 * 조건이 그때그때 달라지는 목록 검색. 쓰인 조건만 JPQL에 붙인다.
 * 조건이 더 늘어나면 QueryDSL로 옮긴다. (docs/03-roadmap.md 매물 CRUD + 검색)
 */
@Repository
@RequiredArgsConstructor
public class ListingQueryRepository {

    private final EntityManager entityManager;

    /** size + 1개까지 가져온다. 1개가 더 있으면 다음 페이지가 있다. */
    public List<Listing> search(ListingSearchCondition condition) {
        StringBuilder jpql = new StringBuilder(
                "select l from Listing l join fetch l.book b where l.deletedAt is null and l.status in :statuses");
        Map<String, Object> params = new HashMap<>();
        params.put("statuses", condition.statuses());

        if (condition.query() != null) {
            jpql.append(" and (lower(l.title) like :query escape '\\'")
                    .append(" or lower(b.title) like :query escape '\\'")
                    .append(" or lower(b.author) like :query escape '\\')");
            params.put("query", "%" + escapeLike(condition.query().toLowerCase(Locale.ROOT)) + "%");
        }
        if (condition.conditions() != null && !condition.conditions().isEmpty()) {
            jpql.append(" and l.conditionGrade in :conditions");
            params.put("conditions", condition.conditions());
        }
        if (condition.tradeMethod() != null) {
            jpql.append(" and l.tradeMethod in :tradeMethods");
            params.put("tradeMethods", acceptedTradeMethods(condition.tradeMethod()));
        }
        if (condition.minPrice() != null) {
            jpql.append(" and l.price >= :minPrice");
            params.put("minPrice", condition.minPrice());
        }
        if (condition.maxPrice() != null) {
            jpql.append(" and l.price <= :maxPrice");
            params.put("maxPrice", condition.maxPrice());
        }

        if (condition.sellerId() != null) {
            jpql.append(" and l.seller.id = :sellerId");
            params.put("sellerId", condition.sellerId());
        }
        if (condition.bookId() != null) {
            jpql.append(" and b.id = :bookId");
            params.put("bookId", condition.bookId());
        }

        ListingCursor cursor = condition.cursor();
        switch (condition.sort()) {
            case LATEST -> {
                if (cursor != null) {
                    jpql.append(" and l.id < :cursorId");
                    params.put("cursorId", cursor.id());
                }
                jpql.append(" order by l.id desc");
            }
            case PRICE_ASC -> {
                if (cursor != null) {
                    jpql.append(" and (l.price > :cursorPrice or (l.price = :cursorPrice and l.id < :cursorId))");
                    params.put("cursorPrice", cursor.price());
                    params.put("cursorId", cursor.id());
                }
                jpql.append(" order by l.price asc, l.id desc");
            }
            case PRICE_DESC -> {
                if (cursor != null) {
                    jpql.append(" and (l.price < :cursorPrice or (l.price = :cursorPrice and l.id < :cursorId))");
                    params.put("cursorPrice", cursor.price());
                    params.put("cursorId", cursor.id());
                }
                jpql.append(" order by l.price desc, l.id desc");
            }
        }

        TypedQuery<Listing> query = entityManager.createQuery(jpql.toString(), Listing.class);
        params.forEach(query::setParameter);
        return query.setMaxResults(condition.size() + 1).getResultList();
    }

    /** 판매글 id → 첫 번째 이미지(sort_order 0) 주소. 이미지가 없는 판매글은 빠진다. */
    public Map<Long, String> thumbnails(Collection<Long> listingIds) {
        if (listingIds.isEmpty()) {
            return Map.of();
        }
        return entityManager.createQuery("""
                        select i.listing.id, i.imageUrl from ListingImage i
                        where i.listing.id in :ids and i.sortOrder = 0""", Object[].class)
                .setParameter("ids", listingIds)
                .getResultList().stream()
                .collect(Collectors.toMap(row -> (Long) row[0], row -> (String) row[1]));
    }

    /** 직거래·택배 필터는 둘 다 가능한(BOTH) 판매글도 포함한다. */
    private static Collection<TradeMethod> acceptedTradeMethods(TradeMethod method) {
        return method == TradeMethod.BOTH ? EnumSet.of(TradeMethod.BOTH) : EnumSet.of(method, TradeMethod.BOTH);
    }

    /** 검색어의 %, _ 를 와일드카드가 아닌 글자로 찾는다. */
    public static String escapeLike(String value) {
        return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}
