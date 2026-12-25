package com.doodok.domain.book;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.queryParam;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import com.doodok.global.exception.BusinessException;
import java.time.LocalDate;
import org.hamcrest.Matchers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

/**
 * 국립중앙도서관 응답 → ExternalBook 변환과 오류 처리. 실제 API는 부르지 않는다.
 * 응답 모양은 2026-12-25 실제 응답으로 확인했다.
 */
class NlkBookSearchClientTest {

    private static final String RESPONSE = """
            {
              "PAGE_NO": "1", "TOTAL_COUNT": "23",
              "docs": [
                {
                  "TITLE": "데미안", "AUTHOR": "헤르만 헤세 지음 ; 전영애 옮김", "PUBLISHER": "민음사",
                  "EA_ISBN": "9788937460449", "PRE_PRICE": "9,000원", "PUBLISH_PREDATE": "20001220",
                  "TITLE_URL": "https://image/demian.jpg", "BOOK_INTRODUCTION": "싱클레어의 성장 이야기",
                  "KDC": "853", "EBOOK_YN": "N", "SUBJECT": "문학"
                },
                { "TITLE": "데미안 전자책", "EA_ISBN": "9791100000002", "EBOOK_YN": "Y" },
                { "TITLE": "ISBN 없는 책", "EA_ISBN": "", "EBOOK_YN": "N" },
                {
                  "TITLE": "값이 빈 책", "AUTHOR": " ", "EA_ISBN": "9791100000001", "PRE_PRICE": "",
                  "PUBLISH_PREDATE": "2000", "TITLE_URL": "", "KDC": "", "EBOOK_YN": "N"
                }
              ]
            }
            """;

    private MockRestServiceServer server;
    private NlkBookSearchClient client;

    @BeforeEach
    void setUp() {
        RestClient.Builder builder = RestClient.builder();
        server = MockRestServiceServer.bindTo(builder).build();
        client = new NlkBookSearchClient(builder, "test-key");
    }

    @Test
    void searchByTitleMapsDocsAndSkipsEbooksAndBooksWithoutIsbn13() {
        server.expect(requestTo(Matchers.startsWith("https://www.nl.go.kr/seoji/SearchApi.do")))
                .andExpect(queryParam("cert_key", "test-key"))
                .andExpect(queryParam("result_style", "json"))
                .andExpect(queryParam("page_no", "2"))
                .andExpect(queryParam("title", Matchers.anything()))
                // 공공 API가 JSON을 text/html로 보내도 읽는다.
                .andRespond(withSuccess(RESPONSE, MediaType.TEXT_HTML));

        BookSearchClient.Page page = client.search("데미안", 2);

        assertThat(page.items()).containsExactly(
                new ExternalBook("9788937460449", "데미안", "헤르만 헤세, 전영애", "민음사",
                        LocalDate.of(2000, 12, 20), 9000, "https://image/demian.jpg", "싱클레어의 성장 이야기", "853"),
                new ExternalBook("9791100000001", "값이 빈 책", null, null, null, null, null, null, null));
        assertThat(page.hasNext()).isTrue(); // 2쪽 × 10건 < 23건
        server.verify();
    }

    @Test
    void searchByIsbnWhenQueryIsDigits() {
        server.expect(requestTo(Matchers.startsWith("https://www.nl.go.kr/seoji/SearchApi.do")))
                .andExpect(queryParam("isbn", "9788937460449"))
                .andRespond(withSuccess(RESPONSE, MediaType.APPLICATION_JSON));

        assertThat(client.search("978-89-374-6044-9", 3).hasNext()).isFalse(); // 3쪽 × 10건 ≥ 23건
        server.verify();
    }

    @Test
    void searchEncodesQueryAsData() {
        server.expect(request -> assertThat(request.getURI().getRawQuery()).endsWith("&title=C%2B%2B%20%7Bjava%7D%20%EC%B1%85"))
                .andRespond(withSuccess(RESPONSE, MediaType.APPLICATION_JSON));

        client.search("C++ {java} 책", 1);

        server.verify();
    }

    @Test
    void searchConvertsIsbn10ToIsbn13() {
        server.expect(queryParam("isbn", "9788937460449"))
                .andRespond(withSuccess(RESPONSE, MediaType.APPLICATION_JSON));

        client.search("89-374-6044-0", 1);

        server.verify();
        assertThat(NlkBookSearchClient.toIsbn13("899100104X")).isEqualTo("9788991001046");
    }

    @Test
    void cleanAuthorDropsRoleLabels() {
        assertThat(NlkBookSearchClient.cleanAuthor("지은이: 한강")).isEqualTo("한강");
        assertThat(NlkBookSearchClient.cleanAuthor("저자 : 헤르만 헤세;역자 : 지선유;")).isEqualTo("헤르만 헤세, 지선유");
        assertThat(NlkBookSearchClient.cleanAuthor("헤르만 헤세 원작 ;조경희 엮음 ;제딧 그림")).isEqualTo("헤르만 헤세, 조경희, 제딧");
        // 아래는 실제 응답에서 본 형식
        assertThat(NlkBookSearchClient.cleanAuthor("생텍주페리 지음 송태효 옮김")).isEqualTo("생텍주페리, 송태효");
        assertThat(NlkBookSearchClient.cleanAuthor("Antoine de Saint-Exupery 著;金慶淳 옮김")).isEqualTo("Antoine de Saint-Exupery, 金慶淳");
        assertThat(NlkBookSearchClient.cleanAuthor("최태규 편저")).isEqualTo("최태규");
        assertThat(NlkBookSearchClient.cleanAuthor("노벨 편집부 엮음")).isEqualTo("노벨 편집부");
        assertThat(NlkBookSearchClient.cleanAuthor("원작자 : 므앙이")).isEqualTo("므앙이");
        assertThat(NlkBookSearchClient.cleanAuthor("홍길동 글, 김철수 그림")).isEqualTo("홍길동, 김철수");
        assertThat(NlkBookSearchClient.cleanAuthor("글·그림: 백희나")).isEqualTo("백희나");
        assertThat(NlkBookSearchClient.cleanAuthor("지은이, 옮긴이: 홍길동")).isEqualTo("홍길동");
        // 붙여 쓴 역할어는 이름이 잘릴 수 있어 그대로 둔다.
        assertThat(NlkBookSearchClient.cleanAuthor("홍길동지음")).isEqualTo("홍길동지음");
        assertThat(NlkBookSearchClient.cleanAuthor(" ; ")).isNull();
    }

    @Test
    void findByIsbn13ReturnsExactMatchOnly() {
        server.expect(requestTo(Matchers.startsWith("https://www.nl.go.kr/seoji/SearchApi.do")))
                .andExpect(queryParam("isbn", "9791100000001"))
                .andRespond(withSuccess(RESPONSE, MediaType.APPLICATION_JSON));

        assertThat(client.findByIsbn13("9791100000001")).map(ExternalBook::title).contains("값이 빈 책");
    }

    @Test
    void errorResponsesBecomeBookSearchUnavailable() {
        server.expect(requestTo(Matchers.startsWith("https://www.nl.go.kr")))
                .andRespond(withSuccess("{\"RESULT\":\"ERROR\",\"ERR_CODE\":\"011\"}", MediaType.APPLICATION_JSON));
        assertThatThrownBy(() -> client.search("데미안", 1)).isInstanceOf(BusinessException.class);

        server.reset();
        server.expect(requestTo(Matchers.startsWith("https://www.nl.go.kr"))).andRespond(withSuccess("<html>", MediaType.TEXT_HTML));
        assertThatThrownBy(() -> client.search("데미안", 1)).isInstanceOf(BusinessException.class);

        server.reset();
        server.expect(requestTo(Matchers.startsWith("https://www.nl.go.kr"))).andRespond(withServerError());
        assertThatThrownBy(() -> client.findByIsbn13("9788937460449")).isInstanceOf(BusinessException.class);
    }
}
