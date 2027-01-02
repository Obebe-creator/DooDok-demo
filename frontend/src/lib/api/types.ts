import type { components } from "./schema";

/**
 * 백엔드 OpenAPI 스펙에서 생성한 타입(schema.d.ts)에 이름을 붙여 둔다.
 * 스키마 이름으로 꺼내므로 springdoc이 응답 content-type을 바꿔도 영향이 없다.
 */
type Schemas = components["schemas"];

export type ErrorBody = Schemas["ErrorResponse"];
export type FieldError = Schemas["FieldErrorDetail"];

export type EmailVerificationRequest = Schemas["EmailVerificationRequest"];
export type EmailVerificationResponse = Schemas["EmailVerificationResponse"];
export type EmailVerificationConfirmRequest = Schemas["EmailVerificationConfirmRequest"];
export type SignupTokenResponse = Schemas["SignupTokenResponse"];
export type SignupRequest = Schemas["SignupRequest"];
export type SignupResponse = Schemas["SignupResponse"];
/** 비밀번호가 있으면 currentPassword, 없으면(소셜로만 가입) 이메일로 받은 code를 보낸다. */
export type PasswordChangeRequest = Schemas["PasswordChangeRequest"];
export type LoginRequest = Schemas["LoginRequest"];
export type TokenResponse = Schemas["TokenResponse"];

export type BookSearchResponse = Schemas["BookSearchResponse"];
export type BookSearchItem = Schemas["Item"];
export type BookResponse = Schemas["BookResponse"];
export type BookStats = Schemas["BookStatsResponse"];
export type ListingCreateRequest = Schemas["ListingCreateRequest"];
export type ListingUpdateRequest = Schemas["ListingUpdateRequest"];
export type ListingDetailResponse = Schemas["ListingDetailResponse"];
export type ListingSummary = Schemas["ListingSummaryResponse"];
export type ListingPage = Schemas["CursorResponseListingSummaryResponse"];
export type TradeMethod = ListingCreateRequest["tradeMethod"];

export type BookshelfItem = Schemas["BookshelfItemResponse"];
export type BookshelfStatus = BookshelfItem["status"];
export type BookshelfPage = Schemas["CursorResponseBookshelfItemResponse"];
export type BookshelfCounts = Schemas["BookshelfCountsResponse"];
export type BookshelfAddRequest = Schemas["BookshelfAddRequest"];
export type UserUpdateRequest = Schemas["UserUpdateRequest"];

/** 프로필 이미지는 등록 전까지 null이다. 스펙에 nullable 표시가 없어 여기서 바로잡는다. */
export type CurrentUser = Omit<Schemas["MeResponse"], "profileImageUrl"> & {
  profileImageUrl: string | null;
};

export type Review = Schemas["ReviewResponse"];
export type ReviewVisibility = Review["visibility"];
export type ReviewCreateRequest = Schemas["ReviewCreateRequest"];
/** 수정 본문. 작성 요청에서 bookId를 뺀 것 */
export type ReviewContent = Schemas["ReviewContent"];
export type ReviewPage = Schemas["CursorResponseReviewResponse"];
export type ReviewBookSummary = Schemas["ReviewBookSummary"];
export type ReviewBookPage = Schemas["PageResponseReviewBookSummary"];
