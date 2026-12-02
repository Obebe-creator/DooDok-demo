package com.doodok.domain.listing;

import com.doodok.domain.book.Book;
import com.doodok.domain.user.User;
import com.doodok.global.entity.BaseTimeEntity;
import com.doodok.global.exception.BusinessException;
import jakarta.persistence.CascadeType;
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
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 판매글. 삭제는 deleted_at으로 소프트 삭제한다. (채팅·거래 기록이 판매글을 계속 가리키도록)
 * 스키마: db/migration/V6__create_listings.sql
 */
@Entity
@Table(name = "listings")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Listing extends BaseTimeEntity {

    /** 판매글 하나에 올릴 수 있는 이미지 수 */
    public static final int MAX_IMAGES = 5;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "seller_id", nullable = false)
    private User seller;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "book_id", nullable = false)
    private Book book;

    @Column(nullable = false, length = 100)
    private String title;

    @Column(nullable = false)
    private int price;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 1, columnDefinition = "varchar(1)")
    private ConditionGrade conditionGrade;

    @Column(columnDefinition = "text")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private TradeMethod tradeMethod;

    @Column(length = 100)
    private String tradePlace;

    private Integer shippingFee;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private ListingStatus status;

    private Instant deletedAt;

    @OneToMany(mappedBy = "listing", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("sortOrder ASC")
    private List<ListingImage> images = new ArrayList<>();

    /**
     * 판매 중 상태로 만든다. 이미지 순서는 보낸 순서. 이미지 수(MAX_IMAGES 이하)는 요청 검증에서 막는다. 거래 방법별 필수 값이 맞지 않으면 INVALID_TRADE_OPTION.
     *
     * <pre>
     * DIRECT   : 장소 필수, 배송비 없음
     * DELIVERY : 장소 없음, 배송비 필수 (0이면 배송비 포함)
     * BOTH     : 장소·배송비 모두 필수
     * </pre>
     */
    public static Listing create(User seller, Book book, String title, int price, ConditionGrade conditionGrade,
            String description, TradeMethod tradeMethod, String tradePlace, Integer shippingFee,
            List<String> imageUrls) {
        Listing listing = new Listing();
        listing.seller = seller;
        listing.book = book;
        listing.status = ListingStatus.ON_SALE;
        listing.update(title, price, conditionGrade, description, tradeMethod, tradePlace, shippingFee, imageUrls);
        return listing;
    }

    /** 판매 중일 때만 고칠 수 있다. 도서는 바꿀 수 없다. 검증 규칙은 create와 같다. */
    public void update(String title, int price, ConditionGrade conditionGrade, String description,
            TradeMethod tradeMethod, String tradePlace, Integer shippingFee, List<String> imageUrls) {
        if (status != ListingStatus.ON_SALE) {
            throw new BusinessException(ListingErrorCode.LISTING_NOT_EDITABLE);
        }
        String place = blankToNull(tradePlace);
        validateTradeOption(tradeMethod, place, shippingFee);
        this.title = title.strip();
        this.price = price;
        this.conditionGrade = conditionGrade;
        this.description = blankToNull(description);
        this.tradeMethod = tradeMethod;
        this.tradePlace = place;
        this.shippingFee = shippingFee;

        // 같은 순서 자리는 주소만 바꾼다. 지우고 새로 넣으면 Hibernate가 INSERT를 DELETE보다 먼저 보내
        // (listing_id, sort_order) 유니크 제약에 걸린다.
        for (int order = 0; order < imageUrls.size(); order++) {
            if (order < images.size()) {
                images.get(order).changeUrl(imageUrls.get(order));
            } else {
                images.add(new ListingImage(this, imageUrls.get(order), (short) order));
            }
        }
        while (images.size() > imageUrls.size()) {
            images.remove(images.size() - 1);
        }
    }

    /** 소프트 삭제. 예약 중이면 거래가 진행 중이므로 지울 수 없다. */
    public void delete() {
        if (status == ListingStatus.RESERVED) {
            throw new BusinessException(ListingErrorCode.LISTING_RESERVED);
        }
        deletedAt = Instant.now();
    }

    /** 판매 중 ↔ 숨김만 바꾼다. 예약·판매 완료는 거래 API로만 바뀐다. */
    public void changeVisibility(boolean hidden) {
        if (status != ListingStatus.ON_SALE && status != ListingStatus.HIDDEN) {
            throw new BusinessException(ListingErrorCode.LISTING_NOT_EDITABLE,
                    "예약 중이거나 판매 완료된 판매글은 숨기거나 다시 올릴 수 없습니다.");
        }
        status = hidden ? ListingStatus.HIDDEN : ListingStatus.ON_SALE;
    }

    static void validateTradeOption(TradeMethod method, String place, Integer shippingFee) {
        boolean needsPlace = method != TradeMethod.DELIVERY;
        boolean needsShippingFee = method != TradeMethod.DIRECT;
        if (needsPlace != (place != null)) {
            throw new BusinessException(ListingErrorCode.INVALID_TRADE_OPTION,
                    needsPlace ? "직거래 장소를 입력해 주세요." : "택배 거래에는 직거래 장소를 보내지 않습니다.");
        }
        if (needsShippingFee != (shippingFee != null)) {
            throw new BusinessException(ListingErrorCode.INVALID_TRADE_OPTION,
                    needsShippingFee ? "배송비를 입력해 주세요. 배송비 포함이면 0을 입력합니다." : "직거래에는 배송비를 보내지 않습니다.");
        }
    }

    public boolean isSoldBy(Long userId) {
        return userId != null && seller.getId().equals(userId);
    }

    /** 숨김 판매글은 판매자 본인만 볼 수 있다. */
    public boolean isVisibleTo(Long userId) {
        return status != ListingStatus.HIDDEN || isSoldBy(userId);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }
}
