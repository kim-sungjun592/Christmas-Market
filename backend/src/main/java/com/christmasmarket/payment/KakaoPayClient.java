package com.christmasmarket.payment;

import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import com.christmasmarket.common.ApiException;
import com.fasterxml.jackson.databind.JsonNode;

/**
 * 카카오페이 단건결제 API (결제 준비 → 사용자 결제 → 결제 승인).
 * 테스트: 가맹점 코드(cid) TC0ONETIME + 카카오페이 개발자 사이트의 Secret key(dev)
 */
@Component
public class KakaoPayClient {

    private static final String BASE = "https://open-api.kakaopay.com/online/v1/payment";

    private final String secretKey;
    private final String cid;
    private final RestClient http = PayHttp.create();

    public KakaoPayClient(
            @Value("${kakaopay.secret-key:}") String secretKey,
            @Value("${kakaopay.cid:TC0ONETIME}") String cid) {
        this.secretKey = secretKey;
        this.cid = cid;
    }

    public boolean enabled() {
        return !secretKey.isBlank();
    }

    /** 결제 준비: tid 와 결제창 주소(next_redirect_*_url)를 돌려받아요 */
    public JsonNode ready(String orderId, String userId, String itemName, long amount,
            String approvalUrl, String cancelUrl, String failUrl) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("cid", cid);
        body.put("partner_order_id", orderId);
        body.put("partner_user_id", userId);
        body.put("item_name", itemName);
        body.put("quantity", 1);
        body.put("total_amount", amount);
        body.put("tax_free_amount", 0);
        body.put("approval_url", approvalUrl);
        body.put("cancel_url", cancelUrl);
        body.put("fail_url", failUrl);
        return post("/ready", body, "결제 준비");
    }

    /** 결제 승인: 사용자가 결제를 마치고 approval_url 로 돌아올 때 붙는 pg_token 으로 호출해요 */
    public JsonNode approve(String tid, String orderId, String userId, String pgToken) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("cid", cid);
        body.put("tid", tid);
        body.put("partner_order_id", orderId);
        body.put("partner_user_id", userId);
        body.put("pg_token", pgToken);
        return post("/approve", body, "결제 승인");
    }

    private JsonNode post(String path, Map<String, Object> body, String what) {
        try {
            return http.post()
                    .uri(BASE + path)
                    .header(HttpHeaders.AUTHORIZATION, "SECRET_KEY " + secretKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(JsonNode.class);
        } catch (RestClientResponseException e) {
            HttpStatus status = e.getStatusCode().is4xxClientError()
                    ? HttpStatus.BAD_REQUEST : HttpStatus.BAD_GATEWAY;
            throw new ApiException(status, "카카오페이 " + what + "에 실패했어요: HTTP "
                    + e.getStatusCode().value() + " " + e.getResponseBodyAsString());
        }
    }
}
