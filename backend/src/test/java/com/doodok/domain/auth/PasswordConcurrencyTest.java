package com.doodok.domain.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.doodok.domain.user.User;
import com.doodok.domain.user.UserRepository;
import com.doodok.global.exception.BusinessException;
import com.doodok.support.IntegrationTest;
import com.doodok.support.IntegrationTestHelper;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.locks.LockSupport;
import java.util.function.Supplier;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.support.TransactionTemplate;

@IntegrationTest
class PasswordConcurrencyTest {
    private static final String EMAIL = "reader@doodok.com";
    private static final String OLD = "Passw0rd!";
    private static final String NEW = "N3wPassw0rd!";

    @Autowired private UserRepository users;
    @Autowired private PasswordEncoder encoder;
    @Autowired private PasswordService passwords;
    @Autowired private LoginService login;
    @Autowired private SocialLoginService social;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private TransactionTemplate transactions;
    @Autowired private IntegrationTestHelper helper;
    private Long id;

    @BeforeEach
    void setUp() {
        id = users.save(User.create(EMAIL, encoder.encode(OLD), "책읽는곰")).getId();
    }

    @AfterEach
    void cleanUp() {
        helper.cleanUp();
    }

    private LoginService.Session change() {
        return passwords.change(id, new PasswordChangeRequest(OLD, null, NEW));
    }

    private LoginService.Session oldLogin() {
        return login.login(EMAIL, OLD, "127.0.0.1");
    }

    @Test
    void changeRevokesRefreshIssuedByConcurrentRotation() throws Exception {
        String token = oldLogin().refreshToken();
        assertRevokedAfterChange(() -> login.refresh(token));
    }

    @Test
    void changeRevokesConcurrentPasswordLogin() throws Exception {
        assertRevokedAfterChange(this::oldLogin);
    }

    @Test
    void changeRevokesConcurrentLinkedSocialLogin() throws Exception {
        social.login(SocialProvider.GOOGLE, "sub", EMAIL, true, true);
        assertRevokedAfterChange(() -> social.login(SocialProvider.GOOGLE, "sub", null, false, false));
    }

    private void assertRevokedAfterChange(Supplier<LoginService.Session> first) throws Exception {
        var pair = overlap(first, this::change);
        assertThatThrownBy(() -> login.refresh(pair.first().refreshToken()))
                .isInstanceOf(BusinessException.class)
                .extracting(e -> ((BusinessException) e).getErrorCode()).isEqualTo(AuthErrorCode.INVALID_REFRESH_TOKEN);
        assertOnlySession(pair.second());
    }

    @Test
    void waitingRefreshCannotRotateRevokedToken() throws Exception {
        String token = oldLogin().refreshToken();
        assertRejectedAfterChange(() -> login.refresh(token), AuthErrorCode.INVALID_REFRESH_TOKEN);
    }

    @Test
    void waitingLoginCannotUseOldPassword() throws Exception {
        assertRejectedAfterChange(this::oldLogin, AuthErrorCode.INVALID_CREDENTIALS);
    }

    @Test
    void onlyFirstChangeWithSameCurrentPasswordSucceeds() throws Exception {
        assertRejectedAfterChange(() -> passwords.change(id, new PasswordChangeRequest(OLD, null, "OtherPass1!")),
                AuthErrorCode.INVALID_CURRENT_PASSWORD);
        assertThat(encoder.matches(NEW, users.findById(id).orElseThrow().getPasswordHash())).isTrue();
    }

    private void assertRejectedAfterChange(Supplier<LoginService.Session> second, AuthErrorCode expected)
            throws Exception {
        var pair = overlap(this::change, () -> {
            try {
                second.get();
                throw new AssertionError("비밀번호 변경 전 인증 정보로 요청이 성공했습니다.");
            } catch (BusinessException e) {
                return e.getErrorCode();
            }
        });
        assertThat(pair.second()).isEqualTo(expected);
        assertOnlySession(pair.first());
    }

    private void assertOnlySession(LoginService.Session session) {
        assertThat(jdbc.queryForObject("SELECT count(*) FROM refresh_tokens WHERE user_id = ?", Long.class, id))
                .isEqualTo(1L);
        assertThat(login.refresh(session.refreshToken()).response().user().id()).isEqualTo(id);
    }

    private record Pair<T>(LoginService.Session first, T second) {}

    // 첫 요청을 커밋하기 전에 다른 연결에서 두 번째 요청이 실제로 잠금 대기에 들어가는지 확인한다.
    private <T> Pair<T> overlap(Supplier<LoginService.Session> first, Supplier<T> second) throws Exception {
        try (var pool = Executors.newSingleThreadExecutor()) {
            var pending = transactions.execute(status -> {
                var session = first.get();
                var future = pool.submit(second::get);
                long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(10);
                while (!future.isDone() && System.nanoTime() < deadline) {
                    if (Boolean.TRUE.equals(jdbc.queryForObject("""
                            SELECT EXISTS (SELECT FROM pg_locks
                            WHERE NOT granted AND pg_backend_pid() = ANY(pg_blocking_pids(pid)))
                            """, Boolean.class))) {
                        return new Pair<>(session, future);
                    }
                    LockSupport.parkNanos(TimeUnit.MILLISECONDS.toNanos(20));
                }
                throw new AssertionError("두 번째 요청이 첫 요청의 잠금을 기다리지 않았습니다.");
            });
            return new Pair<>(pending.first(), pending.second().get(10, TimeUnit.SECONDS));
        }
    }
}
