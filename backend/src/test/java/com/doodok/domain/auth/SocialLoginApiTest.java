package com.doodok.domain.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.doodok.domain.user.User;
import com.doodok.domain.user.UserRepository;
import com.doodok.global.exception.BusinessException;
import com.doodok.support.IntegrationTest;
import com.doodok.support.IntegrationTestHelper;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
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
    void firstLoginCreatesUserAndNextLoginFindsSameUser() {
        var first = service.login(SocialProvider.GOOGLE, "google-sub-1", " Reader@Gmail.com ", true);
        User user = users.findById(first.response().user().id()).orElseThrow();
        assertThat(user.getEmail()).isEqualTo(EMAIL);
        assertThat(user.getPasswordHash()).isNull();
        assertThat(user.getNickname()).matches("독자\\d{6}");

        // 다음 로그인은 이메일이 바뀌어도 소셜 계정 id로 찾는다.
        var second = service.login(SocialProvider.GOOGLE, "google-sub-1", "changed@gmail.com", true);
        assertThat(second.response().user().id()).isEqualTo(user.getId());
        assertThat(users.count()).isEqualTo(1);
    }

    @Test
    void verifiedEmailLinksExistingAccountAndPasswordLoginStillWorks() throws Exception {
        User existing = users.saveAndFlush(User.create(EMAIL, passwords.encode("Passw0rd!"), "책읽는곰"));

        var session = service.login(SocialProvider.GOOGLE, "google-sub-1", EMAIL, true);

        assertThat(session.response().user().id()).isEqualTo(existing.getId());
        assertThat(jdbc.queryForObject("SELECT count(*) FROM user_social_accounts WHERE user_id = ?",
                Integer.class, existing.getId())).isEqualTo(1);
        login(EMAIL, "Passw0rd!").andExpect(status().isOk());
    }

    @Test
    void unverifiedOrMissingEmailIsRejected() {
        assertThatThrownBy(() -> service.login(SocialProvider.GOOGLE, "google-sub-1", EMAIL, false))
                .isInstanceOf(BusinessException.class)
                .extracting(e -> ((BusinessException) e).getErrorCode())
                .isEqualTo(AuthErrorCode.SOCIAL_EMAIL_UNAVAILABLE);
        assertThatThrownBy(() -> service.login(SocialProvider.GOOGLE, "google-sub-1", null, true))
                .isInstanceOf(BusinessException.class);
        assertThat(users.count()).isZero();
    }

    @Test
    void socialOnlyUserCannotLoginWithPassword() throws Exception {
        service.login(SocialProvider.GOOGLE, "google-sub-1", EMAIL, true);

        login(EMAIL, "Passw0rd!")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"));
    }

    private ResultActions login(String email, String password) throws Exception {
        return mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"));
    }
}
