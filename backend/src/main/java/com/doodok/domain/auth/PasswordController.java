package com.doodok.domain.auth;

import com.doodok.domain.user.User;
import com.doodok.global.exception.ErrorResponse;

import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 로그인한 회원의 비밀번호 설정·변경. /api/auth 밖에 두어 Access Token이 만료되면 TOKEN_EXPIRED를 받게 한다. */
@RestController
@RequestMapping("/api/users/me/password")
@SecurityRequirement(name = "bearerAuth")
public class PasswordController {

    private final PasswordService service;
    private final boolean secureCookie;

    public PasswordController(PasswordService service, @Value("${doodok.auth.secure-cookie:true}") boolean secureCookie) {
        this.service = service;
        this.secureCookie = secureCookie;
    }

    @ApiResponse(responseCode = "202", description = "가입 이메일로 인증 코드 발송 접수")
    @ApiResponse(responseCode = "409", description = "이미 비밀번호가 있음",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @ApiResponse(responseCode = "429", description = "인증 코드 요청 한도 초과",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @PostMapping("/email-verifications")
    public ResponseEntity<EmailVerificationResponse> sendPasswordCode(
            @Parameter(hidden = true) @AuthenticationPrincipal User user, HttpServletRequest http) {
        return ResponseEntity.accepted().body(service.sendCode(user, http.getRemoteAddr()));
    }

    @ApiResponse(responseCode = "200", description = "비밀번호 변경, 모든 기기 로그아웃 후 이 기기의 토큰 재발급")
    @ApiResponse(responseCode = "400", description = "새 비밀번호 형식 오류, 현재 비밀번호 불일치, 인증 코드 불일치·만료",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @ApiResponse(responseCode = "429", description = "현재 비밀번호 또는 인증 코드 입력 한도 초과",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @PutMapping
    public ResponseEntity<LoginService.TokenResponse> changePassword(
            @Parameter(hidden = true) @AuthenticationPrincipal User user,
            @Valid @RequestBody PasswordChangeRequest request) {
        var session = service.change(user.getId(), request);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .header(HttpHeaders.SET_COOKIE,
                        LoginController.refreshCookie(session.refreshToken(), LoginService.REFRESH_TTL, secureCookie))
                .body(session.response());
    }
}
