package com.doodok.domain.auth;

import com.doodok.domain.user.User;
import com.doodok.domain.user.UserRepository;
import com.doodok.global.exception.BusinessException;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** 로그인한 회원의 비밀번호 변경. 소셜로만 가입해 비밀번호가 없으면 이메일 코드로 확인하고 처음 설정한다. */
@Service
@RequiredArgsConstructor
public class PasswordService {

    private final UserRepository users;
    private final PasswordEncoder passwords;
    private final JdbcTemplate jdbc;
    private final LoginService loginService;
    private final EmailVerificationService emailVerification;

    public EmailVerificationResponse sendCode(User user, String clientIp) {
        if (user.getPasswordHash() != null) {
            throw new BusinessException(AuthErrorCode.PASSWORD_ALREADY_SET);
        }
        return emailVerification.sendPasswordCode(user.getEmail(), clientIp);
    }

    /** 모든 기기의 Refresh 토큰을 폐기하고, 요청한 기기에서 쓸 세션을 새로 발급한다. */
    @Transactional
    public LoginService.Session change(Long userId, PasswordChangeRequest request) {
        // 인증 필터가 넣어 준 User는 다른 영속성 컨텍스트에서 읽은 것이라 다시 읽는다.
        User user = users.findByIdAndDeletedAtIsNull(userId).orElseThrow();
        if (user.getPasswordHash() == null) {
            if (request.code() == null) {
                throw new BusinessException(AuthErrorCode.EMAIL_VERIFICATION_CODE_MISMATCH);
            }
            emailVerification.verifyPasswordCode(user.getEmail(), request.code());
        } else {
            // 로그인된 기기를 손에 넣은 사람이 현재 비밀번호를 대입해 맞히는 것을 막는다.
            loginService.checkLimit("password-change", userId.toString(), 10);
            if (request.currentPassword() == null
                    || !passwords.matches(request.currentPassword(), user.getPasswordHash())) {
                throw new BusinessException(AuthErrorCode.INVALID_CURRENT_PASSWORD);
            }
        }
        String newHash = passwords.encode(request.newPassword());
        // 로그인·재발급과 같은 순서로 회원을 먼저 잠그고, 다른 변경이 먼저 끝났으면 덮어쓰지 않는다.
        if (users.lockForPasswordChange(userId, user.getPasswordHash()).isEmpty()) {
            throw new BusinessException(user.getPasswordHash() == null
                    ? AuthErrorCode.PASSWORD_ALREADY_SET : AuthErrorCode.INVALID_CURRENT_PASSWORD);
        }
        user.changePassword(newHash);
        jdbc.update("DELETE FROM refresh_tokens WHERE user_id = ?", userId);
        return loginService.issue(user);
    }
}
