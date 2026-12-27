package com.doodok.domain.auth;

import com.doodok.global.exception.ErrorResponse;

import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.time.Duration;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 소셜 계정에서 쓸 이메일을 받지 못했을 때, 이메일을 직접 인증받아 로그인을 마친다. 시작은 {@link OAuth2LoginHandler}. */
@RestController
@RequestMapping("/api/auth/social/email-verifications")
public class SocialLoginController {

    static final String PENDING_COOKIE = "socialPending";

    private final SocialLoginService service;
    private final boolean secureCookie;

    public SocialLoginController(SocialLoginService service,
                                 @Value("${doodok.auth.secure-cookie:true}") boolean secureCookie) {
        this.service = service;
        this.secureCookie = secureCookie;
    }

    @ApiResponse(responseCode = "202", description = "인증 코드 발송 접수")
    @ApiResponse(responseCode = "400", description = "요청 검증 실패 또는 소셜 로그인 시간 만료",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @ApiResponse(responseCode = "429", description = "인증 코드 요청 한도 초과",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @PostMapping
    public ResponseEntity<EmailVerificationResponse> sendSocialEmailCode(
            @CookieValue(name = PENDING_COOKIE, required = false) String token,
            @Valid @RequestBody EmailVerificationRequest request, HttpServletRequest http) {
        return ResponseEntity.accepted().body(service.sendEmailCode(token, request.email(), http.getRemoteAddr()));
    }

    /** 콜백과 같이 Refresh 쿠키만 준다. 프런트는 홈을 새로 열어 세션을 복원한다. */
    @ApiResponse(responseCode = "204", description = "로그인 완료 및 Refresh 쿠키 설정", content = @Content)
    @ApiResponse(responseCode = "400", description = "요청 검증 실패, 인증 코드 불일치·만료 또는 소셜 로그인 시간 만료",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @ApiResponse(responseCode = "409", description = "이 이메일의 회원에 다른 소셜 계정이 이미 연결됨",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @ApiResponse(responseCode = "429", description = "인증 코드 입력 한도 초과",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @PostMapping("/confirm")
    public ResponseEntity<Void> confirmSocialEmailCode(
            @CookieValue(name = PENDING_COOKIE, required = false) String token,
            @Valid @RequestBody EmailVerificationConfirmRequest request) {
        var session = service.completeWithEmail(token, request.email(), request.code());
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE,
                        LoginController.refreshCookie(session.refreshToken(), LoginService.REFRESH_TTL, secureCookie),
                        LoginController.authCookie(PENDING_COOKIE, "", Duration.ZERO, secureCookie))
                .build();
    }
}
