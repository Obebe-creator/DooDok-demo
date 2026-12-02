package com.doodok.domain.listing;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ListingRepository extends JpaRepository<Listing, Long> {

    /** 상세 화면용. 도서·판매자를 함께 가져온다. 이미지는 지연 로딩으로 한 번 더 조회한다. */
    @Query("select l from Listing l join fetch l.book join fetch l.seller where l.id = :id and l.deletedAt is null")
    Optional<Listing> findDetailById(@Param("id") Long id);
}
