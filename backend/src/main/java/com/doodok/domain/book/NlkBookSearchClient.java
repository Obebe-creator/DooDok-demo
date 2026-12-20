package com.doodok.domain.book;

import com.doodok.global.exception.BusinessException;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.json.JsonMapper;

/**
 * 국립중앙도서관 ISBN 서지정보 API. https://www.nl.go.kr/NL/contents/N31101030500.do
 * 서점(경쟁사) 링크 의무가 없는 공공 서지 데이터라 이것을 쓴다. 분류(KDC)도 준다.
 * 검색은 필드별이라 숫자 10·13자리는 ISBN으로, 나머지는 서명(title)으로 찾는다.
 */
@Slf4j
public class NlkBookSearchClient implements BookSearchClient {

    static final int PAGE_SIZE = 10;
    private static final JsonMapper JSON = JsonMapper.builder().build();

    private final RestClient restClient;
    private final String certKey;

    public NlkBookSearchClient(String certKey) {
        this(RestClient.builder().requestFactory(timeouts()), certKey);
    }

    /** 테스트에서 MockRestServiceServer를 붙인 builder를 넣는다. */
    NlkBookSearchClient(RestClient.Builder builder, String certKey) {
        this.restClient = builder.baseUrl("https://www.nl.go.kr").build();
        this.certKey = certKey;
    }

    private static SimpleClientHttpRequestFactory timeouts() {
        var factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(2));
        factory.setReadTimeout(Duration.ofSeconds(3));
        return factory;
    }

    @Override
    public Page search(String query, int page) {
        String digits = query.replace("-", "").replace(" ", "");
        boolean isbn = digits.matches("\\d{10}|\\d{13}");
        Response response = call(isbn ? "isbn" : "title", isbn ? digits : query, page, PAGE_SIZE);
        List<ExternalBook> items = response.docs().stream()
                .map(NlkBookSearchClient::toBook)
                .filter(Objects::nonNull)
                .toList();
        long total = parseLong(response.totalCount());
        return new Page(items, (long) page * PAGE_SIZE < total && page < MAX_PAGE);
    }

    @Override
    public Optional<ExternalBook> findByIsbn13(String isbn13) {
        return call("isbn", isbn13, 1, PAGE_SIZE).docs().stream()
                .map(NlkBookSearchClient::toBook)
                .filter(book -> book != null && book.isbn13().equals(isbn13))
                .findFirst();
    }

    private Response call(String field, String value, int page, int size) {
        try {
            // 공공 API가 JSON을 charset 없는 text/html로 보내는 경우가 있어 바이트로 받아 UTF-8로 직접 읽는다.
            byte[] bytes = restClient.get()
                    .uri(uri -> uri.path("/seoji/SearchApi.do")
                            .queryParam("cert_key", certKey)
                            .queryParam("result_style", "json")
                            .queryParam("page_no", page)
                            .queryParam("page_size", size)
                            .queryParam(field, value)
                            .build())
                    .retrieve()
                    .body(byte[].class);
            String body = bytes == null ? null : new String(bytes, StandardCharsets.UTF_8);
            Response response = body == null ? null : JSON.readValue(body, Response.class);
            if (response == null || response.docs() == null) {
                // 인증키 오류(010·011) 등은 docs 없이 오류 코드만 온다.
                throw new RestClientException("Unexpected response: " + abbreviate(body));
            }
            return response;
        } catch (RestClientException | JacksonException e) {
            log.warn("NLK book search failed: {}", e.getMessage());
            throw new BusinessException(BookErrorCode.BOOK_SEARCH_UNAVAILABLE);
        }
    }

    /** ISBN-13이나 제목이 없는 문서, 전자책은 null (중고 거래·서재는 종이책 기준) */
    static ExternalBook toBook(Doc doc) {
        String isbn13 = blankToNull(doc.isbn());
        if (isbn13 == null || !isbn13.matches("\\d{13}") || blankToNull(doc.title()) == null
                || "Y".equals(doc.ebook())) {
            return null;
        }
        Integer price = parsePrice(doc.price());
        return new ExternalBook(isbn13, doc.title().strip(), blankToNull(doc.author()), blankToNull(doc.publisher()),
                parseDate(doc.publishDate()), price, blankToNull(doc.coverUrl()), blankToNull(doc.introduction()),
                blankToNull(doc.kdc()));
    }

    /** "20001220" 형태. 다른 형식이면 숫자만 모아 8자리일 때만 읽는다. */
    private static LocalDate parseDate(String value) {
        String digits = value == null ? "" : value.replaceAll("\\D", "");
        if (digits.length() != 8) {
            return null;
        }
        try {
            return LocalDate.parse(digits, DateTimeFormatter.BASIC_ISO_DATE);
        } catch (DateTimeParseException e) {
            return null;
        }
    }

    /** "9000", "9,000원" 모두 9000. 0 이하·숫자 없음은 null */
    private static Integer parsePrice(String value) {
        long price = parseLong(value);
        return price > 0 && price <= Integer.MAX_VALUE ? (int) price : null;
    }

    private static long parseLong(String value) {
        String digits = value == null ? "" : value.replaceAll("\\D", "");
        if (digits.isEmpty() || digits.length() > 18) {
            return 0;
        }
        return Long.parseLong(digits);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }

    private static String abbreviate(String body) {
        return body == null ? "null" : body.substring(0, Math.min(body.length(), 200));
    }

    record Response(@JsonProperty("TOTAL_COUNT") String totalCount, List<Doc> docs) {
    }

    /** 응답 값은 모두 문자열이다. */
    record Doc(
            @JsonProperty("TITLE") String title,
            @JsonProperty("AUTHOR") String author,
            @JsonProperty("PUBLISHER") String publisher,
            @JsonProperty("EA_ISBN") String isbn,
            @JsonProperty("PRE_PRICE") String price,
            @JsonProperty("PUBLISH_PREDATE") String publishDate,
            @JsonProperty("TITLE_URL") String coverUrl,
            @JsonProperty("BOOK_INTRODUCTION") String introduction,
            @JsonProperty("KDC") String kdc,
            @JsonProperty("EBOOK_YN") String ebook) {
    }
}
