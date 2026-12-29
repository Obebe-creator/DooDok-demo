package com.doodok.domain.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.doodok.domain.user.User;
import com.doodok.domain.user.UserRepository;
import com.doodok.global.exception.BusinessException;
import com.doodok.support.FakeEmailSender;
import com.doodok.support.IntegrationTest;
import com.doodok.support.IntegrationTestHelper;
import jakarta.servlet.http.Cookie;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@IntegrationTest
class SocialLoginApiTest {

    private static final String EMAIL = "reader@gmail.com";

    @Autowired
    private MockMvc mvc;
    @Autowired
    private SocialLoginService service;
    @Autowired
    private UserRepository users;
    @Autowired
    private PasswordEncoder passwords;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private IntegrationTestHelper helper;
    @Autowired
    private FakeEmailSender emailSender;
    @Autowired
    private EmailVerificationService verification;

    @AfterEach
    void tearDown() {
        helper.cleanUp();
    }

    @Test
    void startRedirectsToGoogleWithState() throws Exception {
        mvc.perform(get("/api/auth/oauth/google"))
                .andExpect(status().is3xxRedirection())
                .andExpect(header().string(HttpHeaders.LOCATION, startsWith("https://accounts.google.com/o/oauth2/v2/auth?")))
                .andExpect(header().string(HttpHeaders.LOCATION, containsString("state=")));
    }

    @Test
    void startRedirectsToKakaoWithoutScope() throws Exception {
        mvc.perform(get("/api/auth/oauth/kakao"))
                .andExpect(status().is3xxRedirection())
                .andExpect(header().string(HttpHeaders.LOCATION, startsWith("https://kauth.kakao.com/oauth/authorize?")))
                .andExpect(header().string(HttpHeaders.LOCATION, containsString("state=")))
                .andExpect(header().string(HttpHeaders.LOCATION, not(containsString("scope="))));
    }

    @Test
    void pendingSocialLoginLinksExistingAccountAfterEmailCode() throws Exception {
        User existing = users.saveAndFlush(User.create(EMAIL, passwords.encode("Passw0rd!"), "책읽는곰"));
        String token = service.savePending(SocialProvider.KAKAO, "kakao-1");

        socialEmail("", token, "{\"email\":\"Reader@Gmail.com\"}").andExpect(status().isAccepted());
        String code = emailSender.latestCodeFor(EMAIL);
        String wrong = code.equals("000000") ? "000001" : "000000";
        socialEmail("/confirm", token, codeBody(wrong))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("EMAIL_VERIFICATION_CODE_MISMATCH"));
        assertThat(jdbc.queryForObject("SELECT count(*) FROM user_social_accounts", Integer.class)).isZero();

        socialEmail("/confirm", token, codeBody(code))
                .andExpect(status().isNoContent())
                .andExpect(cookie().exists("refreshToken"))
                .andExpect(cookie().maxAge("socialPending", 0));

        // 다음 로그인은 이메일 없이도 연결된 회원으로 된다. 쓴 토큰은 다시 쓸 수 없다.
        assertThat(service.login(SocialProvider.KAKAO, "kakao-1", null, false, false).response().user().id())
                .isEqualTo(existing.getId());
        socialEmail("", token, "{\"email\":\"" + EMAIL + "\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("SOCIAL_LOGIN_EXPIRED"));
    }

    @Test
    void googleAccountLinksToPasswordlessKakaoMemberAfterEmailCode() throws Exception {
        Long memberId = service.login(SocialProvider.KAKAO, "kakao-1", EMAIL, true, false).response().user().id();
        String token = service.savePending(SocialProvider.GOOGLE, "google-sub-1");
        socialEmail("", token, "{\"email\":\"" + EMAIL + "\"}").andExpect(status().isAccepted());

        socialEmail("/confirm", token, codeBody(emailSender.latestCodeFor(EMAIL))).andExpect(status().isNoContent());

        assertThat(service.login(SocialProvider.GOOGLE, "google-sub-1", null, false, false).response().user().id())
                .isEqualTo(memberId);
    }

    @Test
    void pendingSocialLoginCreatesUserForNewEmail() throws Exception {
        String token = service.savePending(SocialProvider.KAKAO, "kakao-1");
        socialEmail("", token, "{\"email\":\"" + EMAIL + "\"}").andExpect(status().isAccepted());

        socialEmail("/confirm", token, codeBody(emailSender.latestCodeFor(EMAIL))).andExpect(status().isNoContent());

        assertThat(users.findByEmailAndDeletedAtIsNull(EMAIL)).isPresent();
    }

    @Test
    void signupCodeCannotCompleteSocialLogin() throws Exception {
        String token = service.savePending(SocialProvider.KAKAO, "kakao-1");
        verification.sendCode(EMAIL, "127.0.0.1");
        String code = emailSender.latestCodeFor(EMAIL);

        socialEmail("", token, "{\"email\":\"" + EMAIL + "\"}")
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("EMAIL_VERIFICATION_TOO_FREQUENT"));
        socialEmail("/confirm", token, codeBody(code))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("EMAIL_VERIFICATION_CODE_MISMATCH"))
                .andExpect(cookie().doesNotExist("refreshToken"));
        assertThat(users.count()).isZero();
        assertThat(verification.confirm(EMAIL, code).signupToken()).isNotBlank();
    }

    @Test
    void socialCodeCannotIssueSignupToken() throws Exception {
        String token = service.savePending(SocialProvider.KAKAO, "kakao-1");
        service.sendEmailCode(token, EMAIL, "127.0.0.1");
        String code = emailSender.latestCodeFor(EMAIL);

        mvc.perform(post("/api/auth/email-verifications/confirm")
                        .contentType(MediaType.APPLICATION_JSON).content(codeBody(code)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("EMAIL_VERIFICATION_CODE_MISMATCH"));
        socialEmail("/confirm", token, codeBody(code)).andExpect(status().isNoContent());
    }

    @Test
    void socialCodeOnlyWorksForOriginalPendingRequestAndEmail() throws Exception {
        String original = service.savePending(SocialProvider.KAKAO, "kakao-1");
        String other = service.savePending(SocialProvider.KAKAO, "kakao-2");
        service.sendEmailCode(original, EMAIL, "127.0.0.1");
        String code = emailSender.latestCodeFor(EMAIL);

        socialEmail("/confirm", other, codeBody(code))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("EMAIL_VERIFICATION_CODE_MISMATCH"))
                .andExpect(cookie().doesNotExist("refreshToken"));
        socialEmail("/confirm", original, codeBody(code).replace(EMAIL, "other@example.com"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("EMAIL_VERIFICATION_CODE_EXPIRED"));
        assertThat(users.count()).isZero();
        socialEmail("/confirm", original, codeBody(code)).andExpect(status().isNoContent());
    }

    @Test
    void completedSocialLoginConsumesBothCodeAndPendingToken() throws Exception {
        String token = service.savePending(SocialProvider.KAKAO, "kakao-1");
        service.sendEmailCode(token, EMAIL, "127.0.0.1");
        String code = emailSender.latestCodeFor(EMAIL);

        socialEmail("/confirm", token, codeBody(code)).andExpect(status().isNoContent());
        socialEmail("/confirm", token, codeBody(code))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("SOCIAL_LOGIN_EXPIRED"));
        // 토큰 만료와 별개로 코드 자체도 소비됐는지 확인한다.
        assertThatThrownBy(() -> verification.verifySocialCode(token, EMAIL, code))
                .isInstanceOf(BusinessException.class)
                .extracting(e -> ((BusinessException) e).getErrorCode())
                .isEqualTo(AuthErrorCode.EMAIL_VERIFICATION_CODE_EXPIRED);
    }

    @Test
    void emailCodeWithoutPendingCookieIsRejected() throws Exception {
        mvc.perform(post("/api/auth/social/email-verifications").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + EMAIL + "\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("SOCIAL_LOGIN_EXPIRED"));
        assertThat(emailSender.sentTo(EMAIL)).isEmpty();
    }

    @Test
    void memberWithAnotherAccountOfSameProviderIsRejected() {
        service.login(SocialProvider.KAKAO, "kakao-1", EMAIL, true, true);

        assertThatThrownBy(() -> service.login(SocialProvider.KAKAO, "kakao-2", EMAIL, true, true))
                .isInstanceOf(BusinessException.class)
                .extracting(e -> ((BusinessException) e).getErrorCode())
                .isEqualTo(AuthErrorCode.SOCIAL_ALREADY_LINKED);
    }

    private ResultActions socialEmail(String path, String token, String body) throws Exception {
        return mvc.perform(post("/api/auth/social/email-verifications" + path)
                .cookie(new Cookie("socialPending", token)).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private static String codeBody(String code) {
        return "{\"email\":\"" + EMAIL + "\",\"code\":\"" + code + "\"}";
    }

    @Test
    void firstLoginCreatesUserAndNextLoginFindsSameUser() {
        var first = service.login(SocialProvider.GOOGLE, "google-sub-1", " Reader@Gmail.com ", true, true);
        User user = users.findById(first.response().user().id()).orElseThrow();
        assertThat(user.getEmail()).isEqualTo(EMAIL);
        assertThat(user.getPasswordHash()).isNull();
        assertThat(user.getNickname()).matches("독자\\d{6}");

        // 다음 로그인은 이메일이 바뀌어도 소셜 계정 id로 찾는다.
        var second = service.login(SocialProvider.GOOGLE, "google-sub-1", "changed@gmail.com", true, true);
        assertThat(second.response().user().id()).isEqualTo(user.getId());
        assertThat(users.count()).isEqualTo(1);
    }

    @Test
    void verifiedEmailLinksExistingAccountAndPasswordLoginStillWorks() throws Exception {
        User existing = users.saveAndFlush(User.create(EMAIL, passwords.encode("Passw0rd!"), "책읽는곰"));

        var session = service.login(SocialProvider.GOOGLE, "google-sub-1", EMAIL, true, true);

        assertThat(session.response().user().id()).isEqualTo(existing.getId());
        assertThat(jdbc.queryForObject("SELECT count(*) FROM user_social_accounts WHERE user_id = ?",
                Integer.class, existing.getId())).isEqualTo(1);
        login(EMAIL, "Passw0rd!").andExpect(status().isOk());
    }

    @Test
    void nonAuthoritativeEmailDoesNotLinkExistingAccountButCanCreateNewOne() {
        String external = "reader@company.com";
        User existing = users.saveAndFlush(User.create(external, passwords.encode("Passw0rd!"), "책읽는곰"));

        assertThatThrownBy(() -> service.login(SocialProvider.GOOGLE, "google-sub-1", external, true, false))
                .isInstanceOf(BusinessException.class)
                .extracting(e -> ((BusinessException) e).getErrorCode())
                .isEqualTo(AuthErrorCode.SOCIAL_EMAIL_IN_USE);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM user_social_accounts WHERE user_id = ?",
                Integer.class, existing.getId())).isZero();

        var session = service.login(SocialProvider.GOOGLE, "google-sub-2", "new@company.com", true, false);
        assertThat(session.response().user().id()).isNotEqualTo(existing.getId());
    }

    @Test
    void googleIsAuthoritativeOnlyForGmailOrWorkspace() {
        assertThat(OAuth2LoginHandler.googleIsAuthoritative(googleUser("a@Gmail.com", null))).isTrue();
        assertThat(OAuth2LoginHandler.googleIsAuthoritative(googleUser("a@company.com", "company.com"))).isTrue();
        assertThat(OAuth2LoginHandler.googleIsAuthoritative(googleUser("a@naver.com", null))).isFalse();
    }

    private static OidcUser googleUser(String email, String hd) {
        var claims = new HashMap<String, Object>(Map.of("sub", "google-sub-1", "email", email));
        if (hd != null) claims.put("hd", hd);
        var idToken = new OidcIdToken("token", Instant.now(), Instant.now().plusSeconds(60), claims);
        return new DefaultOidcUser(List.of(), idToken);
    }

    @Test
    void unverifiedOrMissingEmailIsRejected() {
        assertThatThrownBy(() -> service.login(SocialProvider.GOOGLE, "google-sub-1", EMAIL, false, false))
                .isInstanceOf(BusinessException.class)
                .extracting(e -> ((BusinessException) e).getErrorCode())
                .isEqualTo(AuthErrorCode.SOCIAL_EMAIL_UNAVAILABLE);
        assertThatThrownBy(() -> service.login(SocialProvider.GOOGLE, "google-sub-1", null, true, true))
                .isInstanceOf(BusinessException.class);
        assertThat(users.count()).isZero();
    }

    @Test
    void socialOnlyUserCannotLoginWithPassword() throws Exception {
        service.login(SocialProvider.GOOGLE, "google-sub-1", EMAIL, true, true);

        login(EMAIL, "Passw0rd!")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"));
    }

    private ResultActions login(String email, String password) throws Exception {
        return mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"));
    }
}
