package com.doodok.domain.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * PUT /api/users/me/password 요청.
 *
 * @param currentPassword 비밀번호가 있는 회원만 보낸다.
 * @param code            비밀번호가 없는(소셜로만 가입한) 회원만 보낸다. 가입 이메일로 받은 인증 코드
 */
public record PasswordChangeRequest(

        @Size(max = 72, message = "현재 비밀번호가 올바르지 않습니다.")
        String currentPassword,

        @Pattern(regexp = "^\\d{6}$", message = "인증 코드는 숫자 6자리입니다.")
        String code,

        @NotBlank(message = "새 비밀번호는 필수입니다.")
        @Pattern(regexp = SignupRequest.PASSWORD_PATTERN, message = SignupRequest.PASSWORD_MESSAGE)
        String newPassword
) {

    /** 비밀번호와 코드가 로그나 디버거에 그대로 찍히지 않도록 가린다. */
    @Override
    public String toString() {
        return "PasswordChangeRequest[****]";
    }
}
