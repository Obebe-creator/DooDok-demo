package com.doodok.domain.listing;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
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

/** 판매글 이미지. sort_order 0번이 목록 썸네일이다. */
@Entity
@Table(name = "listing_images")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ListingImage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "listing_id", nullable = false)
    private Listing listing;

    @Column(nullable = false, length = 1000)
    private String imageUrl;

    @Column(nullable = false)
    private short sortOrder;

    ListingImage(Listing listing, String imageUrl, short sortOrder) {
        this.listing = listing;
        this.imageUrl = imageUrl;
        this.sortOrder = sortOrder;
    }

    void changeUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }
}
