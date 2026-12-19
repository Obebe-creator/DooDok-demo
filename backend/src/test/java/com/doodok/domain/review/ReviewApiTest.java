package com.doodok.domain.review;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.doodok.domain.book.Book;
import com.doodok.domain.book.BookRepository;
import com.doodok.domain.book.ExternalBook;
import com.doodok.domain.user.User;
import com.doodok.domain.user.UserRepository;
import com.doodok.global.security.AccessTokens;
import com.doodok.support.IntegrationTest;
import com.doodok.support.IntegrationTestHelper;
import com.jayway.jsonpath.JsonPath;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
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
class ReviewApiTest {

    private static final String CONTENT = "싱클레어가 자기 안의 목소리를 따라가는 이야기.";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ReviewRepository reviewRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private BookRepository bookRepository;

    @Autowired
    private AccessTokens accessTokens;

    @Autowired
    private IntegrationTestHelper helper;

    private String readerBearer;
    private String otherBearer;
    private Book demian;

    @BeforeEach
    void setUp() {
        User reader = userRepository.save(User.create("reader@doodok.com", "{noop}x", "책읽는곰"));
        User other = userRepository.save(User.create("other@doodok.com", "{noop}x", "다음장"));
        readerBearer = "Bearer " + accessTokens.issue(reader.getId());
        otherBearer = "Bearer " + accessTokens.issue(other.getId());
        demian = bookRepository.save(Book.from(new ExternalBook("9788937460449", "데미안", "헤르만 헤세", "민음사",
                null, 9000, "https://image/demian.jpg", null)));
    }

    @AfterEach
    void tearDown() {
        helper.cleanUp();
    }

    @Test
    @DisplayName("작성하면 201이고, 그 책은 내 서재의 읽은 책이 된다. 읽고 싶은 책이었으면 옮겨진다")
    void createMarksBookRead() throws Exception {
        mockMvc.perform(post("/api/users/me/bookshelf").header(HttpHeaders.AUTHORIZATION, readerBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"bookId\": %d, \"status\": \"WANT_TO_READ\"}".formatted(demian.getId())))
                .andExpect(status().isCreated());

        create(readerBearer, "PUBLIC", false)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.book.title").value("데미안"))
                .andExpect(jsonPath("$.writer.nickname").value("책읽는곰"))
                .andExpect(jsonPath("$.content").value(CONTENT))
                .andExpect(jsonPath("$.rating").value(5))
                .andExpect(jsonPath("$.isMine").value(true));
        // 같은 책에 또 쓸 수 있고, 서재는 그대로 한 권이다.
        create(readerBearer, "PRIVATE", false).andExpect(status().isCreated());

        mockMvc.perform(get("/api/users/me/bookshelf/counts").header(HttpHeaders.AUTHORIZATION, readerBearer))
                .andExpect(jsonPath("$.wantToRead").value(0))
                .andExpect(jsonPath("$.read").value(1));
        // 서재에 없던 책은 읽은 책으로 담긴다.
        create(otherBearer, "PUBLIC", false).andExpect(status().isCreated());
        mockMvc.perform(get("/api/users/me/bookshelf/counts").header(HttpHeaders.AUTHORIZATION, otherBearer))
                .andExpect(jsonPath("$.read").value(1));
    }

    @Test
    @DisplayName("작성은 로그인·도서·내용 길이·별점·읽은 날짜(한국 날짜 기준 미래 불가)를 검증한다")
    void createValidation() throws Exception {
        create(null, "PUBLIC", false).andExpect(status().isUnauthorized());
        send(readerBearer, "{}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.length()").value(5));
        send(readerBearer, body(demian.getId(), "짧아요", 5, null))
                .andExpect(status().isBadRequest());
        send(readerBearer, body(demian.getId(), " ".repeat(9) + "a", 5, null))
                .andExpect(status().isBadRequest());
        send(readerBearer, body(demian.getId(), CONTENT, 6, null))
                .andExpect(status().isBadRequest());
        send(readerBearer, body(999999L, CONTENT, 5, null))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("BOOK_NOT_FOUND"));

        LocalDate today = LocalDate.now(ZoneId.of("Asia/Seoul"));
        send(readerBearer, body(demian.getId(), CONTENT, 5, today.plusDays(1)))
                .andExpect(status().isBadRequest());
        send(readerBearer, body(demian.getId(), CONTENT, 5, today))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.readDate").value(today.toString()));
    }

    @Test
    @DisplayName("비공개 글은 작성자만 본다. 남이 보면 404, 로그인 없이도 공개 글은 본다")
    void visibility() throws Exception {
        long privateId = id(create(readerBearer, "PRIVATE", false));
        long publicId = id(create(readerBearer, "PUBLIC", false));

        mockMvc.perform(get("/api/reviews/{id}", privateId).header(HttpHeaders.AUTHORIZATION, readerBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.visibility").value("PRIVATE"));
        mockMvc.perform(get("/api/reviews/{id}", privateId).header(HttpHeaders.AUTHORIZATION, otherBearer))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("REVIEW_NOT_FOUND"));
        mockMvc.perform(get("/api/reviews/{id}", privateId)).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/reviews/{id}", publicId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isMine").value(false));
    }

    @Test
    @DisplayName("책별 목록은 공개 글만, 스포일러 글은 본문 없이 준다. 내 목록은 비공개 포함, 책으로 거를 수 있다")
    void lists() throws Exception {
        Book wheel = bookRepository.save(Book.from(new ExternalBook("9788937460661", "수레바퀴 아래서", "헤르만 헤세",
                "민음사", null, 8000, null, null)));
        long spoiler = id(create(readerBearer, "PUBLIC", true));
        id(create(readerBearer, "PRIVATE", false));
        long other = id(create(otherBearer, "PUBLIC", false));
        long wheelReview = id(send(readerBearer, body(wheel.getId(), CONTENT, 4, null)));

        mockMvc.perform(get("/api/books/{id}/reviews", demian.getId()).param("size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].id").value(other))
                .andExpect(jsonPath("$.items[0].content").value(CONTENT))
                .andExpect(jsonPath("$.hasNext").value(true))
                .andExpect(jsonPath("$.nextCursor").value(String.valueOf(other)));
        mockMvc.perform(get("/api/books/{id}/reviews", demian.getId()).param("cursor", String.valueOf(other)))
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].id").value(spoiler))
                .andExpect(jsonPath("$.items[0].hasSpoiler").value(true))
                .andExpect(jsonPath("$.items[0].content").doesNotExist())
                .andExpect(jsonPath("$.hasNext").value(false));
        // 상세에서는 스포일러 본문을 본다.
        mockMvc.perform(get("/api/reviews/{id}", spoiler)).andExpect(jsonPath("$.content").value(CONTENT));

        mockMvc.perform(get("/api/users/me/reviews").header(HttpHeaders.AUTHORIZATION, readerBearer))
                .andExpect(jsonPath("$.items.length()").value(3))
                .andExpect(jsonPath("$.items[0].id").value(wheelReview))
                .andExpect(jsonPath("$.items[2].content").value(CONTENT));
        mockMvc.perform(get("/api/users/me/reviews").param("bookId", String.valueOf(demian.getId()))
                        .header(HttpHeaders.AUTHORIZATION, readerBearer))
                .andExpect(jsonPath("$.items.length()").value(2));
        mockMvc.perform(get("/api/users/me/reviews").param("cursor", "x")
                        .header(HttpHeaders.AUTHORIZATION, readerBearer))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("수정·삭제는 작성자만. 남의 공개 글은 403, 남의 비공개 글은 404, 삭제한 글은 404다")
    void updateAndDelete() throws Exception {
        long id = id(create(readerBearer, "PUBLIC", false));
        long privateId = id(create(readerBearer, "PRIVATE", false));
        String edited = "{\"content\": \"다시 읽으니 데미안이 더 잘 보였다.\", \"rating\": 4, \"visibility\": \"PRIVATE\", \"hasSpoiler\": true}";

        mockMvc.perform(patch("/api/reviews/{id}", id).header(HttpHeaders.AUTHORIZATION, readerBearer)
                        .contentType(MediaType.APPLICATION_JSON).content(edited))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rating").value(4))
                .andExpect(jsonPath("$.visibility").value("PRIVATE"))
                .andExpect(jsonPath("$.hasSpoiler").value(true));

        long publicId = id(create(readerBearer, "PUBLIC", false));
        mockMvc.perform(patch("/api/reviews/{id}", publicId).header(HttpHeaders.AUTHORIZATION, otherBearer)
                        .contentType(MediaType.APPLICATION_JSON).content(edited))
                .andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/reviews/{id}", privateId).header(HttpHeaders.AUTHORIZATION, otherBearer))
                .andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/reviews/{id}", publicId).header(HttpHeaders.AUTHORIZATION, readerBearer))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/reviews/{id}", publicId)).andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/reviews/{id}", publicId).header(HttpHeaders.AUTHORIZATION, readerBearer))
                .andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("발췌는 코드 포인트 기준으로 잘라 이모지를 반쪽 내지 않는다")
    void excerptKeepsSurrogatePairs() {
        assertThat(ReviewBookSummary.excerpt("a".repeat(119) + "😀b")).isEqualTo("a".repeat(119) + "😀");
    }

    @Test
    @DisplayName("둘러보기는 공개 독후감이 있는 책을 모아 세고, 정렬·검색·페이지 번호를 지원한다. 최근 한 줄은 스포일러를 건너뛴다")
    void listBooks() throws Exception {
        Book wheel = bookRepository.save(Book.from(new ExternalBook("9788937460661", "수레바퀴 아래서", "헤르만 헤세",
                "민음사", null, 8000, null, null)));
        Book hidden = bookRepository.save(Book.from(new ExternalBook("9788937460999", "비밀 일기", "아무개",
                "민음사", null, 8000, null, null)));
        long quoted = id(create(otherBearer, "PUBLIC", false));
        // 데미안은 후기 2개·평균 3.0, 수레바퀴는 1개·4.0이라 count와 rating 정렬 순서가 갈린다.
        send(readerBearer, body(demian.getId(), CONTENT, 1, null).replace("\"hasSpoiler\": false", "\"hasSpoiler\": true"));
        create(readerBearer, "PRIVATE", false);
        send(readerBearer, body(hidden.getId(), CONTENT, 1, null).replace("PUBLIC", "PRIVATE"));
        send(readerBearer, body(wheel.getId(), CONTENT, 4, null));

        mockMvc.perform(get("/api/reviews/books"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.items[0].book.title").value("수레바퀴 아래서"))
                .andExpect(jsonPath("$.items[1].book.title").value("데미안"))
                .andExpect(jsonPath("$.items[1].reviewCount").value(2))
                .andExpect(jsonPath("$.items[1].averageRating").value(3.0))
                .andExpect(jsonPath("$.items[1].latestReviewId").value(quoted))
                .andExpect(jsonPath("$.items[1].latestExcerpt").value(CONTENT));
        mockMvc.perform(get("/api/reviews/books").param("sort", "count"))
                .andExpect(jsonPath("$.items[0].book.title").value("데미안"));
        mockMvc.perform(get("/api/reviews/books").param("sort", "rating"))
                .andExpect(jsonPath("$.items[0].book.title").value("수레바퀴 아래서"))
                .andExpect(jsonPath("$.items[0].averageRating").value(4.0));
        mockMvc.perform(get("/api/reviews/books").param("query", "수레"))
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.items[0].book.title").value("수레바퀴 아래서"));

        mockMvc.perform(get("/api/reviews/books").param("page", "2").param("size", "1"))
                .andExpect(jsonPath("$.page").value(2))
                .andExpect(jsonPath("$.totalPages").value(2))
                .andExpect(jsonPath("$.items[0].book.title").value("데미안"));
        mockMvc.perform(get("/api/reviews/books").param("page", "3").param("size", "1"))
                .andExpect(jsonPath("$.items.length()").value(0))
                .andExpect(jsonPath("$.totalElements").value(2));
        mockMvc.perform(get("/api/reviews/books").param("sort", "price")).andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/reviews/books").param("page", "0")).andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("인용 후보 ID가 있어도 본문 조회 시 비공개·삭제·스포일러 글은 제외한다")
    void recheckQuotes() throws Exception {
        long visible = id(create(readerBearer, "PUBLIC", false));
        long hidden = id(create(readerBearer, "PUBLIC", false));
        long deleted = id(create(readerBearer, "PUBLIC", false));
        long spoiler = id(create(readerBearer, "PUBLIC", true));
        List<Long> candidates = List.of(visible, hidden, deleted, spoiler);

        mockMvc.perform(patch("/api/reviews/{id}", hidden).header(HttpHeaders.AUTHORIZATION, readerBearer)
                        .contentType(MediaType.APPLICATION_JSON).content("""
                                {"content":"비공개로 바꾼 독후감 본문입니다.","rating":4,"visibility":"PRIVATE","hasSpoiler":false}
                                """))
                .andExpect(status().isOk());
        mockMvc.perform(delete("/api/reviews/{id}", deleted).header(HttpHeaders.AUTHORIZATION, readerBearer))
                .andExpect(status().isNoContent());

        assertThat(reviewRepository.findQuotableByIds(candidates)).extracting(Review::getId).containsExactly(visible);
    }

    @Test
    @DisplayName("모두 스포일러인 책은 집계에 포함하고 인용 ID와 본문은 null로 반환한다")
    void listBooksOnlySpoilers() throws Exception {
        create(readerBearer, "PUBLIC", true).andExpect(status().isCreated());
        mockMvc.perform(get("/api/reviews/books"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].reviewCount").value(1))
                .andExpect(jsonPath("$.items[0].latestReviewId").value(nullValue()))
                .andExpect(jsonPath("$.items[0].latestExcerpt").value(nullValue()));
    }

    @Test
    @DisplayName("삭제한 글을 제외하고 남은 별점 5, 5, 4의 평균을 4.7로 반올림한다")
    void listBooksExcludesDeletedAndRoundsRating() throws Exception {
        id(create(readerBearer, "PUBLIC", false));
        id(create(otherBearer, "PUBLIC", false));
        long latest = id(send(readerBearer, body(demian.getId(), CONTENT, 4, null)));
        long deleted = id(send(readerBearer, body(demian.getId(), CONTENT, 1, null)));
        mockMvc.perform(delete("/api/reviews/{id}", deleted).header(HttpHeaders.AUTHORIZATION, readerBearer))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/reviews/books"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].reviewCount").value(3))
                .andExpect(jsonPath("$.items[0].averageRating").value(4.7))
                .andExpect(jsonPath("$.items[0].latestReviewId").value(latest));
    }

    private ResultActions create(String bearer, String visibility, boolean spoiler) throws Exception {
        return send(bearer, "{\"bookId\": %d, \"content\": \"%s\", \"rating\": 5, \"visibility\": \"%s\", \"hasSpoiler\": %s}"
                .formatted(demian.getId(), CONTENT, visibility, spoiler));
    }

    private ResultActions send(String bearer, String body) throws Exception {
        var request = post("/api/reviews")
                .contentType(MediaType.APPLICATION_JSON).content(body);
        if (bearer != null) {
            request.header(HttpHeaders.AUTHORIZATION, bearer);
        }
        return mockMvc.perform(request);
    }

    private static String body(Long bookId, String content, int rating, LocalDate readDate) {
        return "{\"bookId\": %d, \"content\": \"%s\", \"rating\": %d, \"readDate\": %s, \"visibility\": \"PUBLIC\", \"hasSpoiler\": false}"
                .formatted(bookId, content, rating, readDate == null ? "null" : "\"" + readDate + "\"");
    }

    private static long id(ResultActions result) throws Exception {
        return ((Number) JsonPath.read(result.andReturn().getResponse().getContentAsString(), "$.id")).longValue();
    }
}
