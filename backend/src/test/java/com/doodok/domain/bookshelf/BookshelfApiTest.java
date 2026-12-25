package com.doodok.domain.bookshelf;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.doodok.domain.book.Book;
import com.doodok.domain.book.BookRepository;
import com.doodok.domain.book.ExternalBook;
import com.doodok.domain.listing.ConditionGrade;
import com.doodok.domain.listing.Listing;
import com.doodok.domain.listing.ListingRepository;
import com.doodok.domain.listing.TradeMethod;
import com.doodok.domain.review.Review;
import com.doodok.domain.review.ReviewContent;
import com.doodok.domain.review.ReviewRepository;
import com.doodok.domain.review.ReviewVisibility;
import com.doodok.domain.user.User;
import com.doodok.domain.user.UserRepository;
import com.doodok.global.security.AccessTokens;
import com.doodok.support.IntegrationTest;
import com.doodok.support.IntegrationTestHelper;
import com.jayway.jsonpath.JsonPath;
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
class BookshelfApiTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private BookRepository bookRepository;

    @Autowired
    private ListingRepository listingRepository;

    @Autowired
    private ReviewRepository reviewRepository;

    @Autowired
    private AccessTokens accessTokens;

    @Autowired
    private IntegrationTestHelper helper;

    private User reader;
    private String readerBearer;
    private String otherBearer;
    private Book demian;
    private Book wheel;

    @BeforeEach
    void setUp() {
        reader = userRepository.save(User.create("reader@doodok.com", "{noop}x", "책읽는곰"));
        User other = userRepository.save(User.create("other@doodok.com", "{noop}x", "다음장"));
        readerBearer = "Bearer " + accessTokens.issue(reader.getId());
        otherBearer = "Bearer " + accessTokens.issue(other.getId());
        demian = bookRepository.save(Book.from(new ExternalBook("9788937460449", "데미안", "헤르만 헤세", "민음사",
                null, 9000, "https://image/demian.jpg", null)));
        wheel = bookRepository.save(Book.from(new ExternalBook("9788937460661", "수레바퀴 아래서", "헤르만 헤세", "민음사",
                null, 8000, null, null)));
    }

    @AfterEach
    void tearDown() {
        helper.cleanUp();
    }

    @Test
    @DisplayName("담으면 201과 항목을 돌려주고, 같은 책을 또 담으면 409다")
    void add() throws Exception {
        add(readerBearer, demian, "WANT_TO_READ")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("WANT_TO_READ"))
                .andExpect(jsonPath("$.book.title").value("데미안"))
                .andExpect(jsonPath("$.book.coverImageUrl").value("https://image/demian.jpg"))
                .andExpect(jsonPath("$.onSaleCount").value(0))
                .andExpect(jsonPath("$.lowestPrice").doesNotExist());

        add(readerBearer, demian, "READ")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("BOOKSHELF_ITEM_EXISTS"));
        // 다른 사람은 같은 책을 담을 수 있다.
        add(otherBearer, demian, "READ").andExpect(status().isCreated());
    }

    @Test
    @DisplayName("담기는 로그인·도서·필수 값을 검증한다")
    void addValidation() throws Exception {
        mockMvc.perform(post("/api/users/me/bookshelf").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"bookId\": %d, \"status\": \"READ\"}".formatted(demian.getId())))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/users/me/bookshelf").header(HttpHeaders.AUTHORIZATION, readerBearer)
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.length()").value(2));
        mockMvc.perform(post("/api/users/me/bookshelf").header(HttpHeaders.AUTHORIZATION, readerBearer)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"bookId\": 999999, \"status\": \"READ\"}"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("BOOK_NOT_FOUND"));
    }

    @Test
    @DisplayName("목록은 칸별 최신순이고, 판매 중 매물 수와 최저가를 함께 준다")
    void list() throws Exception {
        long demianItem = id(add(readerBearer, demian, "WANT_TO_READ"));
        long wheelItem = id(add(readerBearer, wheel, "WANT_TO_READ"));
        add(otherBearer, demian, "WANT_TO_READ");

        User seller = userRepository.save(User.create("seller@doodok.com", "{noop}x", "판매자"));
        sell(seller, demian, 7000);
        sell(seller, demian, 5000);
        Listing hidden = sell(seller, demian, 1000);
        hidden.changeVisibility(true);
        listingRepository.save(hidden);

        mockMvc.perform(get("/api/users/me/bookshelf").param("status", "WANT_TO_READ").param("size", "1")
                        .header(HttpHeaders.AUTHORIZATION, readerBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].id").value(wheelItem))
                .andExpect(jsonPath("$.items[0].onSaleCount").value(0))
                .andExpect(jsonPath("$.hasNext").value(true))
                .andExpect(jsonPath("$.nextCursor").value(String.valueOf(wheelItem)));

        mockMvc.perform(get("/api/users/me/bookshelf").param("status", "WANT_TO_READ")
                        .param("cursor", String.valueOf(wheelItem)).header(HttpHeaders.AUTHORIZATION, readerBearer))
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].id").value(demianItem))
                .andExpect(jsonPath("$.items[0].onSaleCount").value(2))
                .andExpect(jsonPath("$.items[0].lowestPrice").value(5000))
                .andExpect(jsonPath("$.hasNext").value(false));

        mockMvc.perform(get("/api/users/me/bookshelf").param("status", "READ")
                        .header(HttpHeaders.AUTHORIZATION, readerBearer))
                .andExpect(jsonPath("$.items.length()").value(0));

        mockMvc.perform(get("/api/users/me/bookshelf/counts").header(HttpHeaders.AUTHORIZATION, readerBearer))
                .andExpect(jsonPath("$.wantToRead").value(2))
                .andExpect(jsonPath("$.read").value(0));

        mockMvc.perform(get("/api/users/me/bookshelf").param("status", "READ").param("cursor", "abc")
                        .header(HttpHeaders.AUTHORIZATION, readerBearer))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("항목마다 이 책에 내가 쓴 최신 독후감 id를 준다. 삭제한 글과 남의 글은 빼고, 없으면 null이다")
    void myReviewId() throws Exception {
        add(readerBearer, demian, "READ");
        add(readerBearer, wheel, "READ");
        User other = userRepository.findByEmailAndDeletedAtIsNull("other@doodok.com").orElseThrow();
        review(reader, demian, false);
        long latest = review(reader, demian, false);
        review(reader, demian, true);
        review(other, demian, false);
        review(reader, wheel, true);

        mockMvc.perform(get("/api/users/me/bookshelf").param("status", "READ")
                        .header(HttpHeaders.AUTHORIZATION, readerBearer))
                .andExpect(jsonPath("$.items[0].book.title").value("수레바퀴 아래서"))
                .andExpect(jsonPath("$.items[0].myReviewId").doesNotExist())
                .andExpect(jsonPath("$.items[1].myReviewId").value(latest));
    }

    private long review(User writer, Book book, boolean deleted) {
        Review review = Review.create(writer, book, new ReviewContent("열 글자가 넘는 독후감 본문입니다.", 4, null,
                ReviewVisibility.PRIVATE, false));
        if (deleted) {
            review.delete();
        }
        return reviewRepository.save(review).getId();
    }

    @Test
    @DisplayName("다른 칸으로 옮기고 뺄 수 있다. 남의 항목은 404, 옮길 곳이 없으면 400이다")
    void updateAndRemove() throws Exception {
        long item = id(add(readerBearer, demian, "WANT_TO_READ"));

        update(readerBearer, item, "{}").andExpect(status().isBadRequest());
        update(readerBearer, item, "{\"status\": \"READ\"}")
                .andExpect(jsonPath("$.status").value("READ"));

        update(otherBearer, item, "{\"status\": \"WANT_TO_READ\"}")
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("BOOKSHELF_ITEM_NOT_FOUND"));
        mockMvc.perform(delete("/api/users/me/bookshelf/{id}", item).header(HttpHeaders.AUTHORIZATION, otherBearer))
                .andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/users/me/bookshelf/{id}", item).header(HttpHeaders.AUTHORIZATION, readerBearer))
                .andExpect(status().isNoContent());
        mockMvc.perform(delete("/api/users/me/bookshelf/{id}", item).header(HttpHeaders.AUTHORIZATION, readerBearer))
                .andExpect(status().isNotFound());
        // 뺀 책은 다시 담을 수 있다.
        add(readerBearer, demian, "READ").andExpect(status().isCreated());
    }

    private ResultActions add(String bearer, Book book, String status) throws Exception {
        return mockMvc.perform(post("/api/users/me/bookshelf").header(HttpHeaders.AUTHORIZATION, bearer)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"bookId\": %d, \"status\": \"%s\"}".formatted(book.getId(), status)));
    }

    private ResultActions update(String bearer, long itemId, String body) throws Exception {
        return mockMvc.perform(patch("/api/users/me/bookshelf/{id}", itemId).header(HttpHeaders.AUTHORIZATION, bearer)
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private long id(ResultActions result) throws Exception {
        return ((Number) JsonPath.read(result.andReturn().getResponse().getContentAsString(), "$.id")).longValue();
    }

    private Listing sell(User seller, Book book, int price) {
        return listingRepository.save(Listing.create(seller, book, book.getTitle(), price, ConditionGrade.A, null,
                TradeMethod.DELIVERY, null, 0, List.of()));
    }
}
