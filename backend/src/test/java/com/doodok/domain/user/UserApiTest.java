package com.doodok.domain.user;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.doodok.global.security.AccessTokens;
import com.doodok.support.IntegrationTest;
import com.doodok.support.IntegrationTestHelper;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@IntegrationTest
class UserApiTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private AccessTokens accessTokens;

    @Autowired
    private IntegrationTestHelper helper;

    private User reader;
    private String readerBearer;

    @BeforeEach
    void setUp() {
        reader = userRepository.save(User.create("reader@doodok.com", "{noop}x", "책읽는곰"));
        userRepository.save(User.create("other@doodok.com", "{noop}x", "다음장"));
        readerBearer = "Bearer " + accessTokens.issue(reader.getId());
    }

    @AfterEach
    void tearDown() {
        helper.cleanUp();
    }

    @Test
    @DisplayName("닉네임을 바꾸면 바뀐 내 정보를 돌려준다. 지금 닉네임 그대로 보내도 성공이다")
    void changeNickname() throws Exception {
        update(readerBearer, "책읽는호랑이")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nickname").value("책읽는호랑이"))
                .andExpect(jsonPath("$.email").value("reader@doodok.com"));
        assertThat(userRepository.findById(reader.getId()).orElseThrow().getNickname()).isEqualTo("책읽는호랑이");

        update(readerBearer, "책읽는호랑이").andExpect(status().isOk());
    }

    @Test
    @DisplayName("다른 회원의 닉네임이면 409, 형식이 틀리면 400, 로그인하지 않으면 401이다")
    void validation() throws Exception {
        update(readerBearer, "다음장")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("DUPLICATE_NICKNAME"));
        update(readerBearer, "a").andExpect(status().isBadRequest());
        update(readerBearer, "공백 있음").andExpect(status().isBadRequest());
        mockMvc.perform(patch("/api/users/me").header(HttpHeaders.AUTHORIZATION, readerBearer)
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
        update(null, "책읽는호랑이").andExpect(status().isUnauthorized());
    }

    private ResultActions update(String bearer, String nickname) throws Exception {
        var request = patch("/api/users/me").contentType(MediaType.APPLICATION_JSON)
                .content("{\"nickname\": \"%s\"}".formatted(nickname));
        if (bearer != null) {
            request.header(HttpHeaders.AUTHORIZATION, bearer);
        }
        return mockMvc.perform(request);
    }
}
