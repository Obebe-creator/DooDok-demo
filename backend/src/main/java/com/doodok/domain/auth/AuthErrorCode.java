package com.doodok.domain.auth;

import com.doodok.global.exception.ErrorCode;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

@Getter
@RequiredArgsConstructor
public enum AuthErrorCode implements ErrorCode {

    INVALID_CREDENTIALS(HttpStatus.UNAUTHORIZED, "이메일 또는 비밀번호가 올바르지 않습니다."),
    INVALID_REFRESH_TOKEN(HttpStatus.UNAUTHORIZED, "리프레시 토큰이 만료되었거나 올바르지 않습니다."),
    LOGIN_ATTEMPTS_EXCEEDED(HttpStatus.TOO_MANY_REQUESTS, "시도 횟수가 너무 많습니다. 잠시 후 다시 시도해 주세요."),
    INVALID_CURRENT_PASSWORD(HttpStatus.BAD_REQUEST, "현재 비밀번호가 올바르지 않습니다."),
    PASSWORD_ALREADY_SET(HttpStatus.CONFLICT, "이미 비밀번호가 있습니다. 현재 비밀번호를 입력해 변경해 주세요."),
    EMAIL_VERIFICATION_TOO_FREQUENT(HttpStatus.TOO_MANY_REQUESTS, "인증 코드는 1분에 한 번만 요청할 수 있습니다."),
    EMAIL_VERIFICATION_DAILY_LIMIT(HttpStatus.TOO_MANY_REQUESTS, "오늘 인증 코드 요청 횟수를 모두 사용했습니다. 내일 다시 시도해 주세요."),
    EMAIL_VERIFICATION_IP_LIMIT(HttpStatus.TOO_MANY_REQUESTS, "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요."),
    EMAIL_VERIFICATION_CODE_EXPIRED(HttpStatus.BAD_REQUEST, "인증 코드가 만료되었습니다. 코드를 다시 요청해 주세요."),
    EMAIL_VERIFICATION_CODE_MISMATCH(HttpStatus.BAD_REQUEST, "인증 코드가 일치하지 않습니다."),
    EMAIL_VERIFICATION_ATTEMPTS_EXCEEDED(HttpStatus.TOO_MANY_REQUESTS, "인증 코드 입력 횟수를 초과했습니다. 코드를 다시 요청해 주세요."),
    INVALID_SIGNUP_TOKEN(HttpStatus.BAD_REQUEST, "이메일 인증이 만료되었거나 올바르지 않습니다. 다시 인증해 주세요."),
    SOCIAL_EMAIL_UNAVAILABLE(HttpStatus.BAD_REQUEST, "소셜 계정에서 인증된 이메일을 받지 못했습니다."),
    SOCIAL_EMAIL_IN_USE(HttpStatus.CONFLICT, "같은 이메일로 가입한 계정이 있지만, 소셜 계정이 이 이메일의 주인임을 보증하지 않아 연결하지 않았습니다."),
    SOCIAL_LOGIN_EXPIRED(HttpStatus.BAD_REQUEST, "소셜 로그인 시간이 지났습니다. 소셜 로그인을 다시 시작해 주세요."),
    SOCIAL_ALREADY_LINKED(HttpStatus.CONFLICT, "이 이메일의 계정에는 이미 다른 소셜 계정이 연결되어 있습니다.");

    private final HttpStatus status;
    private final String message;

    @Override
    public String getCode() {
        return name();
    }
}
