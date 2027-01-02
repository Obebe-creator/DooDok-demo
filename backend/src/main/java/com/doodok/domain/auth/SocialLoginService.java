package com.doodok.domain.auth;

import com.doodok.domain.user.User;
import com.doodok.domain.user.UserRepository;
import com.doodok.global.exception.BusinessException;
import java.security.SecureRandom;
import java.time.Duration;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 소셜 계정으로 로그인한다. 처음이면 같은 이메일의 회원에 연결하거나 새로 가입시킨다.
 * 연결 규칙: docs/06-api-spec.md 소셜 로그인
 */
@Service
@RequiredArgsConstructor
public class SocialLoginService {

    static final Duration PENDING_TTL = Duration.ofMinutes(10);
    static final String PENDING_KEY = "social-pending:";

    private static final SecureRandom RANDOM = new SecureRandom();

    private final UserRepository users;
    private final JdbcTemplate jdbc;
    private final LoginService loginService;
    private final StringRedisTemplate redis;
    private final EmailVerificationService emailVerification;

    /**
     * @param email              제공자가 준 이메일. 제공자가 인증한 이메일일 때만 연결·가입에 쓴다.
     * @param emailVerified      제공자가 이메일 소유를 확인한 적이 있는지 (구글 email_verified, 카카오 is_email_verified)
     * @param emailAuthoritative 지금도 그 이메일의 주인임을 제공자가 보증하는지. 이때만 같은 이메일의 기존 회원에 바로 연결한다.
     *                           아니면 이메일 코드로 확인한 뒤 연결한다.
     *                           (구글은 Gmail이거나 hd가 있을 때. 그 밖의 이메일은 구글 계정을 만든 뒤 주인이 바뀌었을 수 있다.
     *                           카카오는 보증하지 않는다)
     */
    // shortcut: 같은 사람이 처음 로그인을 동시에 두 번 하면 유니크 제약에 걸려 한쪽이 실패한다. 드물어서 재시도는 두지 않는다.
    // 소셜 계정이 겹치면 SOCIAL_ALREADY_LINKED, 이메일·닉네임이 겹치면 500이다. (OAuth 콜백은 둘 다 /login?error=social)
    @Transactional
    public LoginService.Session login(SocialProvider provider, String providerUserId, String email,
                                      boolean emailVerified, boolean emailAuthoritative) {
        List<Long> linked = jdbc.queryForList("""
                SELECT u.id FROM user_social_accounts s JOIN users u ON u.id = s.user_id
                WHERE s.provider = ? AND s.provider_user_id = ? AND u.deleted_at IS NULL
                FOR SHARE OF u
                """, Long.class, provider.name(), providerUserId);
        if (!linked.isEmpty()) {
            return loginService.issue(users.getReferenceById(linked.getFirst()));
        }

        String normalized = EmailNormalizer.normalize(email);
        if (!emailVerified || normalized == null || normalized.isBlank() || normalized.length() > 255) {
            throw new BusinessException(AuthErrorCode.SOCIAL_EMAIL_UNAVAILABLE);
        }
        // 자체 가입 이메일은 가입 전에 인증했으므로(ADR 0003), 제공자가 보증하는 같은 이메일이면 같은 사람으로 보고 연결한다.
        User user = users.lockForSocialLogin(normalized).orElse(null);
        if (user != null && !emailAuthoritative) {
            throw new BusinessException(AuthErrorCode.SOCIAL_EMAIL_IN_USE);
        }
        if (user == null) {
            user = users.saveAndFlush(User.createSocial(normalized, newNickname()));
        }
        try {
            jdbc.update("INSERT INTO user_social_accounts (user_id, provider, provider_user_id) VALUES (?, ?, ?)",
                    user.getId(), provider.name(), providerUserId);
        } catch (DuplicateKeyException exception) {
            throw new BusinessException(AuthErrorCode.SOCIAL_ALREADY_LINKED);
        }
        return loginService.issue(user);
    }

    /** 이메일 확인이 남은 소셜 계정을 잠시 보관하고, 이어서 진행할 때 쓸 토큰을 돌려준다. */
    public String savePending(SocialProvider provider, String providerUserId) {
        String token = EmailVerificationService.generateToken();
        redis.opsForValue().set(PENDING_KEY + token, provider.name() + ":" + providerUserId, PENDING_TTL);
        return token;
    }

    /** 보관한 소셜 계정에 쓸 이메일로 인증 코드를 보낸다. email은 정규화된 값이어야 한다. */
    public EmailVerificationResponse sendEmailCode(String pendingToken, String email, String clientIp) {
        getPending(pendingToken);
        return emailVerification.sendSocialCode(pendingToken, email, clientIp);
    }

    /** 코드가 맞으면 이메일 주인임이 확인된 것이므로, 같은 이메일의 회원에 연결하거나 새로 가입시킨다. */
    @Transactional
    public LoginService.Session completeWithEmail(String pendingToken, String email, String code) {
        String[] pending = getPending(pendingToken).split(":", 2);
        emailVerification.verifySocialCode(pendingToken, email, code);
        var session = login(SocialProvider.valueOf(pending[0]), pending[1], email, true, true);
        redis.delete(PENDING_KEY + pendingToken);
        return session;
    }

    private String getPending(String token) {
        String pending = token == null ? null : redis.opsForValue().get(PENDING_KEY + token);
        if (pending == null) {
            throw new BusinessException(AuthErrorCode.SOCIAL_LOGIN_EXPIRED);
        }
        return pending;
    }

    /** 임시 닉네임 "독자" + 숫자 6자리. 회원이 프로필에서 바꾼다. */
    private String newNickname() {
        for (int i = 0; i < 5; i++) {
            String nickname = "독자" + (100000 + RANDOM.nextInt(900000));
            if (!users.existsByNicknameAndDeletedAtIsNull(nickname)) {
                return nickname;
            }
        }
        throw new IllegalStateException("임시 닉네임을 만들지 못했습니다.");
    }
}
