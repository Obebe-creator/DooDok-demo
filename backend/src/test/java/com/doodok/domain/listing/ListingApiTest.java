package com.doodok.domain.listing;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.endsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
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
class ListingApiTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private BookRepository bookRepository;

    @Autowired
    private ListingRepository listingRepository;

    @Autowired
    private AccessTokens accessTokens;

    @Autowired
    private IntegrationTestHelper helper;

    private User seller;
    private String sellerBearer;
    private String otherBearer;
    private Book demian;
    private Book wheel;

    @BeforeEach
    void setUp() {
        seller = userRepository.save(User.create("seller@doodok.com", "{noop}x", "다음장"));
        User other = userRepository.save(User.create("buyer@doodok.com", "{noop}x", "책읽는곰"));
        sellerBearer = "Bearer " + accessTokens.issue(seller.getId());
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
    @DisplayName("등록하면 201과 상세를 돌려주고, 이미지는 보낸 순서대로 저장한다")
    void create() throws Exception {
        create(sellerBearer, """
                {
                  "bookId": %d, "title": "  데미안 깨끗하게 읽었어요 ", "price": 5000, "conditionGrade": "A",
                  "description": "밑줄 없습니다.", "tradeMethod": "BOTH", "tradePlace": "신촌역 2번 출구", "shippingFee": 3000,
                  "imageUrls": ["https://img/1.jpg", "https://img/2.jpg"]
                }
                """.formatted(demian.getId()))
                .andExpect(status().isCreated())
                .andExpect(header().string(HttpHeaders.LOCATION, org.hamcrest.Matchers.matchesPattern("/api/listings/\\d+")))
                .andExpect(jsonPath("$.title").value("데미안 깨끗하게 읽었어요"))
                .andExpect(jsonPath("$.status").value("ON_SALE"))
                .andExpect(jsonPath("$.tradePlace").value("신촌역 2번 출구"))
                .andExpect(jsonPath("$.shippingFee").value(3000))
                .andExpect(jsonPath("$.images[0].url").value("https://img/1.jpg"))
                .andExpect(jsonPath("$.images[1].sortOrder").value(1))
                .andExpect(jsonPath("$.book.title").value("데미안"))
                .andExpect(jsonPath("$.seller.nickname").value("다음장"))
                .andExpect(jsonPath("$.isMine").value(true));

        assertThat(listingRepository.count()).isOne();
    }

    @Test
    @DisplayName("등록은 로그인이 필요하고, 거래 방법 조합·도서·입력값을 검증한다")
    void createValidation() throws Exception {
        String direct = """
                { "bookId": %d, "title": "데미안", "price": 5000, "conditionGrade": "A", "tradeMethod": "DIRECT" %s }
                """;

        mockMvc.perform(post("/api/listings").contentType(MediaType.APPLICATION_JSON)
                        .content(direct.formatted(demian.getId(), ", \"tradePlace\": \"신촌역\"")))
                .andExpect(status().isUnauthorized());

        create(sellerBearer, direct.formatted(demian.getId(), ""))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_TRADE_OPTION"));
        create(sellerBearer, direct.formatted(demian.getId(), ", \"tradePlace\": \"신촌역\", \"shippingFee\": 0"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_TRADE_OPTION"));
        create(sellerBearer, direct.formatted(999_999, ", \"tradePlace\": \"신촌역\""))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("BOOK_NOT_FOUND"));
        create(sellerBearer, """
                { "bookId": %d, "title": "", "price": -1, "conditionGrade": "A", "tradeMethod": "DELIVERY",
                  "shippingFee": 0, "imageUrls": ["http://insecure.jpg"] }
                """.formatted(demian.getId()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"))
                .andExpect(jsonPath("$.errors.length()").value(3));

        assertThat(listingRepository.count()).isZero();
    }

    @Test
    @DisplayName("상세는 로그인 없이 볼 수 있고, 로그인한 판매자에게만 isMine이 true다")
    void detail() throws Exception {
        long id = createDirect(demian, "데미안", 5000);

        mockMvc.perform(get("/api/listings/{id}", id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isMine").value(false))
                .andExpect(jsonPath("$.images.length()").value(0));
        mockMvc.perform(get("/api/listings/{id}", id).header(HttpHeaders.AUTHORIZATION, otherBearer))
                .andExpect(jsonPath("$.isMine").value(false));
        mockMvc.perform(get("/api/listings/{id}", id).header(HttpHeaders.AUTHORIZATION, sellerBearer))
                .andExpect(jsonPath("$.isMine").value(true));
        mockMvc.perform(get("/api/listings/{id}", 999_999))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("LISTING_NOT_FOUND"));
    }

    @Test
    @DisplayName("목록은 최신순이 기본이고, 커서로 다음 페이지를 이어서 가져온다")
    void listLatestWithCursor() throws Exception {
        long first = createDirect(demian, "데미안 1", 5000);
        long second = createDirect(demian, "데미안 2", 4000);
        long third = createDirect(wheel, "수레바퀴 3", 6000);

        String body = mockMvc.perform(get("/api/listings").param("size", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].id").value(third))
                .andExpect(jsonPath("$.items[1].id").value(second))
                .andExpect(jsonPath("$.items[0].book.title").value("수레바퀴 아래서"))
                .andExpect(jsonPath("$.hasNext").value(true))
                .andExpect(jsonPath("$.nextCursor").value(String.valueOf(second)))
                .andReturn().getResponse().getContentAsString();

        mockMvc.perform(get("/api/listings").param("size", "2").param("cursor", JsonPath.<String>read(body, "$.nextCursor")))
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].id").value(first))
                .andExpect(jsonPath("$.hasNext").value(false))
                .andExpect(jsonPath("$.nextCursor").doesNotExist());
    }

    @Test
    @DisplayName("가격순은 같은 가격이 페이지 경계에 걸려도 빠지거나 겹치지 않는다")
    void listByPriceWithTies() throws Exception {
        long a = createDirect(demian, "A", 3000);
        long b = createDirect(demian, "B", 3000);
        long c = createDirect(demian, "C", 3000);
        long d = createDirect(demian, "D", 1000);

        String body = mockMvc.perform(get("/api/listings").param("sort", "price_asc").param("size", "2"))
                .andExpect(jsonPath("$.items[0].id").value(d))
                .andExpect(jsonPath("$.items[1].id").value(c))
                .andExpect(jsonPath("$.nextCursor").value("3000_" + c))
                .andReturn().getResponse().getContentAsString();

        mockMvc.perform(get("/api/listings").param("sort", "price_asc").param("size", "2")
                        .param("cursor", JsonPath.<String>read(body, "$.nextCursor")))
                .andExpect(jsonPath("$.items[0].id").value(b))
                .andExpect(jsonPath("$.items[1].id").value(a))
                .andExpect(jsonPath("$.hasNext").value(false));
    }

    @Test
    @DisplayName("검색어·상태 등급·거래 방법·가격으로 거른다")
    void filter() throws Exception {
        createDirect(demian, "깨끗해요", 5000);
        create(sellerBearer, """
                { "bookId": %d, "title": "택배만 가능", "price": 7000, "conditionGrade": "B",
                  "tradeMethod": "DELIVERY", "shippingFee": 0, "imageUrls": ["https://img/wheel.jpg"] }
                """.formatted(wheel.getId())).andExpect(status().isCreated());

        mockMvc.perform(get("/api/listings").param("query", "수레바퀴"))
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].thumbnailUrl").value("https://img/wheel.jpg"));
        mockMvc.perform(get("/api/listings").param("query", "헤세"))
                .andExpect(jsonPath("$.items.length()").value(2));
        mockMvc.perform(get("/api/listings").param("query", "100%"))
                .andExpect(jsonPath("$.items.length()").value(0));
        mockMvc.perform(get("/api/listings").param("condition", "A,S"))
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].title").value("깨끗해요"));
        mockMvc.perform(get("/api/listings").param("tradeMethod", "DIRECT"))
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].thumbnailUrl").doesNotExist());
        mockMvc.perform(get("/api/listings").param("minPrice", "6000").param("maxPrice", "8000"))
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].title").value("택배만 가능"));
    }

    @Test
    @DisplayName("목록 요청 값을 검증한다")
    void listValidation() throws Exception {
        for (var params : List.of(
                List.of("status", "HIDDEN"),
                List.of("status", "UNKNOWN"),
                List.of("sort", "popular"),
                List.of("size", "51"),
                List.of("cursor", "abc"),
                List.of("minPrice", "-1"))) {
            mockMvc.perform(get("/api/listings").param(params.get(0), params.get(1)))
                    .andExpect(status().isBadRequest());
        }
        mockMvc.perform(get("/api/listings").param("minPrice", "9000").param("maxPrice", "1000"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", endsWith("클 수 없습니다.")));
    }

    private ResultActions create(String bearer, String json) throws Exception {
        return mockMvc.perform(post("/api/listings").header(HttpHeaders.AUTHORIZATION, bearer)
                .contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private long createDirect(Book book, String title, int price) throws Exception {
        String body = create(sellerBearer, """
                { "bookId": %d, "title": "%s", "price": %d, "conditionGrade": "A",
                  "tradeMethod": "DIRECT", "tradePlace": "신촌역" }
                """.formatted(book.getId(), title, price))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(body, "$.id")).longValue();
    }
}
