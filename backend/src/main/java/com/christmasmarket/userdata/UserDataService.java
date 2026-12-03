package com.christmasmarket.userdata;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.christmasmarket.common.ApiException;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

@Service
public class UserDataService {

    /** 저장을 허용하는 항목 (프론트 api/userData.js 의 USER_KEYS 와 동일) */
    public static final Set<String> KEYS = Set.of(
            "cm_wish",       // 찜
            "cm_cart",       // 장바구니
            "cm_orders",     // 주문 내역
            "cm_addresses",  // 배송지
            "cm_coupons",    // 쿠폰
            "cm_gift",       // 기프트카드/적립
            "cm_subs",       // 정기배송
            "cm_reviews",    // 후기
            "cm_inq",        // 1:1 문의
            "cm_refund",     // 환불 계좌
            "cm_recent");    // 최근 본 상품

    private static final int MAX_JSON_CHARS = 500_000;

    private final UserDataRepository repo;
    private final ObjectMapper mapper;

    public UserDataService(UserDataRepository repo, ObjectMapper mapper) {
        this.repo = repo;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public Map<String, JsonNode> all(Long userId) {
        Map<String, JsonNode> out = new LinkedHashMap<>();
        for (UserData d : repo.findByUserId(userId)) {
            try {
                out.put(d.getDataKey(), mapper.readTree(d.getJson()));
            } catch (JsonProcessingException e) {
                // 깨진 항목은 건너뜀
            }
        }
        return out;
    }

    /** 항목 하나를 통째로 덮어씀 (없으면 생성) */
    @Transactional
    public void put(Long userId, String key, JsonNode value) {
        if (!KEYS.contains(key)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "저장할 수 없는 항목이에요.");
        }
        String json = (value == null) ? "null" : value.toString();
        if (json.length() > MAX_JSON_CHARS) {
            throw new ApiException(HttpStatus.PAYLOAD_TOO_LARGE, "저장할 데이터가 너무 커요.");
        }
        UserData d = repo.findByUserIdAndDataKey(userId, key).orElseGet(() -> {
            UserData n = new UserData();
            n.setUserId(userId);
            n.setDataKey(key);
            return n;
        });
        d.setJson(json);
        d.setUpdatedAt(LocalDateTime.now());
        repo.save(d);
    }
}
