package com.christmasmarket.payment;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.Map;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import com.christmasmarket.common.ApiException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

/** 토스페이먼츠 결제 승인 API. 시크릿 키는 서버에서만 사용해요 (프론트에 절대 내려주지 않기). */
@Component
public class TossPaymentsClient {

    private static final String CONFIRM_URL = "https://api.tosspayments.com/v1/payments/confirm";
    private static final ObjectMapper MAPPER = new ObjectMapper();

    private final String secretKey;
    private final RestClient http = PayHttp.create();

    public TossPaymentsClient(@Value("${toss.secret-key:}") String secretKey) {
        this.secretKey = secretKey;
    }

    public boolean enabled() {
        return !secretKey.isBlank();
    }

    /** 결제 승인. 반드시 서버에 저장해둔 금액으로 호출해야 해요. */
    public JsonNode confirm(String paymentKey, String orderId, long amount) {
        // Authorization: Basic base64(시크릿키 + ":")  ← 콜론을 꼭 붙여야 해요
        String basic = Base64.getEncoder()
                .encodeToString((secretKey + ":").getBytes(StandardCharsets.UTF_8));
        try {
            return http.post()
                    .uri(CONFIRM_URL)
                    .header(HttpHeaders.AUTHORIZATION, "Basic " + basic)
                    .header("Idempotency-Key", UUID.randomUUID().toString())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("paymentKey", paymentKey, "orderId", orderId, "amount", amount))
                    .retrieve()
                    .body(JsonNode.class);
        } catch (RestClientResponseException e) {
            String message = "";
            try {
                message = MAPPER.readTree(e.getResponseBodyAsString()).path("message").asText("");
            } catch (Exception ignored) {
                // 본문이 JSON 이 아니면 아래 기본 문구 사용
            }
            if (message.isBlank()) {
                message = "HTTP " + e.getStatusCode().value();
            }
            HttpStatus status = e.getStatusCode().is4xxClientError()
                    ? HttpStatus.BAD_REQUEST : HttpStatus.BAD_GATEWAY;
            throw new ApiException(status, "토스페이먼츠 결제 승인에 실패했어요: " + message);
        }
    }
}
