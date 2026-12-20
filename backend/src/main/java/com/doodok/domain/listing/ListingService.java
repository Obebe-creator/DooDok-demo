package com.doodok.domain.listing;

import com.doodok.domain.book.Book;
import com.doodok.domain.book.BookErrorCode;
import com.doodok.domain.book.BookRepository;
import com.doodok.domain.user.User;
import com.doodok.domain.user.UserRepository;
import com.doodok.global.exception.BusinessException;
import com.doodok.global.exception.CommonErrorCode;
import com.doodok.global.response.CursorResponse;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ListingService {

    private final ListingRepository listingRepository;
    private final ListingQueryRepository listingQueryRepository;
    private final BookRepository bookRepository;
    private final UserRepository userRepository;

    /** 판매 중 상태로 등록한다. 책은 POST /api/books로 먼저 등록된 것이어야 한다. */
    @Transactional
    public ListingDetailResponse create(Long sellerId, ListingCreateRequest request) {
        Book book = bookRepository.findById(request.bookId())
                .orElseThrow(() -> new BusinessException(BookErrorCode.BOOK_NOT_FOUND));
        User seller = userRepository.getReferenceById(sellerId);
        Listing listing = Listing.create(seller, book, request.title(), request.price(), request.conditionGrade(),
                request.description(), request.tradeMethod(), request.tradePlace(), request.shippingFee(),
                request.imageUrlsOrEmpty());
        listingRepository.save(listing);
        return ListingDetailResponse.of(listing, sellerId);
    }

    /** 삭제됐거나, 남의 숨김 판매글이면 없는 것으로 본다. viewerId는 로그인하지 않았으면 null */
    public ListingDetailResponse get(Long listingId, Long viewerId) {
        return ListingDetailResponse.of(findVisible(listingId, viewerId), viewerId);
    }

    @Transactional
    public ListingDetailResponse update(Long listingId, Long userId, ListingUpdateRequest request) {
        Listing listing = findMine(listingId, userId);
        listing.update(request.title(), request.price(), request.conditionGrade(), request.description(),
                request.tradeMethod(), request.tradePlace(), request.shippingFee(), request.imageUrlsOrEmpty());
        return ListingDetailResponse.of(listing, userId);
    }

    @Transactional
    public void delete(Long listingId, Long userId) {
        findMine(listingId, userId).delete();
    }

    @Transactional
    public ListingDetailResponse changeVisibility(Long listingId, Long userId, boolean hidden) {
        Listing listing = findMine(listingId, userId);
        listing.changeVisibility(hidden);
        return ListingDetailResponse.of(listing, userId);
    }

    private Listing findVisible(Long listingId, Long viewerId) {
        return listingRepository.findDetailById(listingId)
                .filter(found -> found.isVisibleTo(viewerId))
                .orElseThrow(() -> new BusinessException(ListingErrorCode.LISTING_NOT_FOUND));
    }

    /** 남의 숨김 판매글은 상세처럼 404로 숨기고, 보이는 남의 판매글이면 403 */
    private Listing findMine(Long listingId, Long userId) {
        Listing listing = findVisible(listingId, userId);
        if (!listing.isSoldBy(userId)) {
            throw new BusinessException(CommonErrorCode.FORBIDDEN);
        }
        return listing;
    }

    public CursorResponse<ListingSummaryResponse> search(String query, Set<ListingStatus> statuses,
            Set<ConditionGrade> conditions, TradeMethod tradeMethod, Integer minPrice, Integer maxPrice, Long bookId,
            String sortValue, String cursorValue, int size) {
        ListingSort sort = ListingSort.from(sortValue);
        var condition = new ListingSearchCondition(blankToNull(query), visibleStatuses(statuses), conditions,
                tradeMethod, minPrice, maxPrice, null, bookId, sort, ListingCursor.parse(cursorValue, sort), size);
        if (minPrice != null && maxPrice != null && minPrice > maxPrice) {
            throw new BusinessException(CommonErrorCode.INVALID_INPUT, "최소 가격이 최대 가격보다 클 수 없습니다.");
        }
        return fetch(condition);
    }

    /** 내 판매글. 숨김도 포함하고, 상태를 고르지 않으면 전부 보여 준다. 최신순만. */
    public CursorResponse<ListingSummaryResponse> searchMine(Long sellerId, Set<ListingStatus> statuses,
            String cursorValue, int size) {
        Set<ListingStatus> mine = statuses == null || statuses.isEmpty() ? EnumSet.allOf(ListingStatus.class) : statuses;
        return fetch(new ListingSearchCondition(null, mine, null, null, null, null, sellerId, null,
                ListingSort.LATEST, ListingCursor.parse(cursorValue, ListingSort.LATEST), size));
    }

    /** 이 책의 판매 중 매물. 없는 책이면 빈 목록이다. */
    public CursorResponse<ListingSummaryResponse> searchByBook(Long bookId, String sortValue, String cursorValue,
            int size) {
        ListingSort sort = ListingSort.from(sortValue);
        return fetch(new ListingSearchCondition(null, EnumSet.of(ListingStatus.ON_SALE), null, null, null, null,
                null, bookId, sort, ListingCursor.parse(cursorValue, sort), size));
    }

    private CursorResponse<ListingSummaryResponse> fetch(ListingSearchCondition condition) {
        List<Listing> listings = listingQueryRepository.search(condition);
        Map<Long, String> thumbnails = listingQueryRepository.thumbnails(listings.stream().map(Listing::getId).toList());
        List<ListingSummaryResponse> items = listings.stream()
                .map(listing -> ListingSummaryResponse.of(listing, thumbnails.get(listing.getId())))
                .toList();
        return CursorResponse.fromFetched(items, condition.size(), last -> ListingCursor.of(last, condition.sort()));
    }

    /** 기본은 판매 중만. 숨김은 판매자 본인 목록(내 판매글)에서만 보여 주므로 여기서는 받지 않는다. */
    private static Set<ListingStatus> visibleStatuses(Set<ListingStatus> requested) {
        if (requested == null || requested.isEmpty()) {
            return EnumSet.of(ListingStatus.ON_SALE);
        }
        if (requested.contains(ListingStatus.HIDDEN)) {
            throw new BusinessException(CommonErrorCode.INVALID_INPUT, "숨김 상태는 목록에서 조회할 수 없습니다.");
        }
        return requested;
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }
}
