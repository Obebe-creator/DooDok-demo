package com.doodok.domain.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.doodok.domain.user.User;
import com.doodok.domain.user.UserRepository;
import com.doodok.global.security.AccessTokens;
import com.doodok.support.FakeEmailSender;
import com.doodok.support.IntegrationTest;
import com.doodok.support.IntegrationTestHelper;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@IntegrationTest
class PasswordApiTest {

    private static final String EMAIL = "reader@doodok.com";
    private static final String OLD = "Passw0rd!";
    private static final String NEW = "N3wPassw0rd!";

    @Autowired
    private MockMvc mvc;
    @Autowired
    private UserRepository users;
    @Autowired
    private PasswordEncoder passwords;
    @Autowired
    private AccessTokens accessTokens;
    @Autowired
    private EmailVerificationService verification;
    @Autowired
    private FakeEmailSender emailSender;
    @Autowired
    private IntegrationTestHelper helper;

    @AfterEach
    void tearDown() {
        helper.cleanUp();
    }

    @Test
    @DisplayName("비밀번호를 바꾸면 다른 기기의 세션은 끊기고, 이 기기는 새 토큰으로 이어진다")
    void changePassword() throws Exception {
        User user = users.save(User.create(EMAIL, passwords.encode(OLD), "책읽는곰"));
        Cookie otherDevice = login(OLD).andExpect(status().isOk()).andReturn().getResponse().getCookie("refreshToken");

        Cookie thisDevice = change(user, "{\"currentPassword\":\"" + OLD + "\",\"newPassword\":\"" + NEW + "\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andReturn().getResponse().getCookie("refreshToken");

        mvc.perform(post("/api/auth/refresh").cookie(otherDevice)).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/auth/refresh").cookie(thisDevice)).andExpect(status().isOk());
        login(OLD).andExpect(status().isUnauthorized());
        login(NEW).andExpect(status().isOk());
    }

    @Test
    @DisplayName("현재 비밀번호가 없거나 틀리면 400이고, 10번을 넘으면 429다. 새 비밀번호 형식도 검사한다")
    void wrongCurrentPassword() throws Exception {
        User user = users.save(User.create(EMAIL, passwords.encode(OLD), "책읽는곰"));

        change(user, "{\"currentPassword\":\"" + OLD + "\",\"newPassword\":\"short\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
        change(user, "{\"newPassword\":\"" + NEW + "\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_CURRENT_PASSWORD"));
        String wrong = "{\"currentPassword\":\"wrong\",\"newPassword\":\"" + NEW + "\"}";
        for (int i = 0; i < 9; i++) {
            change(user, wrong).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("INVALID_CURRENT_PASSWORD"));
        }
        change(user, wrong).andExpect(status().isTooManyRequests());
        assertThat(passwords.matches(OLD, users.findById(user.getId()).orElseThrow().getPasswordHash())).isTrue();
    }

    @Test
    @DisplayName("비밀번호가 없는 회원은 가입 이메일로 받은 코드로 설정하고, 그 뒤 이메일로 로그인할 수 있다")
    void setFirstPassword() throws Exception {
        User user = users.save(User.createSocial(EMAIL, "독자123456"));
        me(user).andExpect(jsonPath("$.hasPassword").value(false));

        change(user, "{\"newPassword\":\"" + NEW + "\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("EMAIL_VERIFICATION_CODE_MISMATCH"));
        sendCode(user).andExpect(status().isAccepted());
        String code = emailSender.latestCodeFor(EMAIL);
        change(user, "{\"code\":\"" + (code.equals("000000") ? "000001" : "000000") + "\",\"newPassword\":\"" + NEW + "\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("EMAIL_VERIFICATION_CODE_MISMATCH"));
        change(user, "{\"code\":\"" + code + "\",\"newPassword\":\"" + NEW + "\"}").andExpect(status().isOk());

        me(user).andExpect(jsonPath("$.hasPassword").value(true));
        login(NEW).andExpect(status().isOk());
        sendCode(user).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("PASSWORD_ALREADY_SET"));
    }

    @Test
    @DisplayName("소셜 로그인용으로 받은 코드로는 비밀번호를 설정할 수 없다")
    void codeForOtherPurpose() throws Exception {
        User user = users.save(User.createSocial(EMAIL, "독자123456"));
        verification.sendSocialCode("pending-token", EMAIL, "127.0.0.1");

        change(user, "{\"code\":\"" + emailSender.latestCodeFor(EMAIL) + "\",\"newPassword\":\"" + NEW + "\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("EMAIL_VERIFICATION_CODE_MISMATCH"));
    }

    @Test
    @DisplayName("로그인하지 않으면 401이다")
    void unauthenticated() throws Exception {
        mvc.perform(post("/api/users/me/password/email-verifications")).andExpect(status().isUnauthorized());
        mvc.perform(put("/api/users/me/password").contentType(MediaType.APPLICATION_JSON)
                .content("{\"newPassword\":\"" + NEW + "\"}")).andExpect(status().isUnauthorized());
    }

    private ResultActions change(User user, String body) throws Exception {
        return mvc.perform(put("/api/users/me/password").header(HttpHeaders.AUTHORIZATION, bearer(user))
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private ResultActions sendCode(User user) throws Exception {
        return mvc.perform(post("/api/users/me/password/email-verifications")
                .header(HttpHeaders.AUTHORIZATION, bearer(user)));
    }

    private ResultActions me(User user) throws Exception {
        return mvc.perform(get("/api/users/me").header(HttpHeaders.AUTHORIZATION, bearer(user)));
    }

    private ResultActions login(String password) throws Exception {
        return mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + EMAIL + "\",\"password\":\"" + password + "\"}"));
    }

    private String bearer(User user) {
        return "Bearer " + accessTokens.issue(user.getId());
    }
}
