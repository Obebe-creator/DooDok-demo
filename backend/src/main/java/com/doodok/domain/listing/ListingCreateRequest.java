package com.doodok.domain.listing;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * 판매글 등록 요청. 거래 방법별 장소·배송비 조합은 {@link Listing#create}에서 검사한다.
 * 이미지는 지금 선택(0~5장)이며, S3 업로드를 붙일 때 1장 이상으로 바꾼다.
 */
public record ListingCreateRequest(
        @NotNull(message = "필수 값입니다.")
        Long bookId,

        @NotBlank(message = "필수 값입니다.") @Size(max = 100, message = "100자 이하로 입력해 주세요.")
        String title,

        @NotNull(message = "필수 값입니다.") @PositiveOrZero(message = "0 이상이어야 합니다.")
        @Max(value = 10_000_000, message = "10,000,000원 이하여야 합니다.")
        Integer price,

        @NotNull(message = "필수 값입니다.")
        ConditionGrade conditionGrade,

        @Size(max = 2000, message = "2000자 이하로 입력해 주세요.")
        String description,

        @NotNull(message = "필수 값입니다.")
        TradeMethod tradeMethod,

        @Size(max = 100, message = "100자 이하로 입력해 주세요.")
        String tradePlace,

        @PositiveOrZero(message = "0 이상이어야 합니다.") @Max(value = 100_000, message = "100,000원 이하여야 합니다.")
        Integer shippingFee,

        @Size(max = Listing.MAX_IMAGES, message = "이미지는 5장까지 올릴 수 있습니다.")
        List<@NotBlank(message = "이미지 주소가 비어 있습니다.") @Size(max = 1000, message = "이미지 주소가 너무 깁니다.")
             @Pattern(regexp = "^https://\\S+$", message = "https 주소여야 합니다.") String> imageUrls) {

    public List<String> imageUrlsOrEmpty() {
        return imageUrls == null ? List.of() : imageUrls;
    }
}
