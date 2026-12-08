package com.christmasmarket.payment;

import java.time.LocalDateTime;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import com.christmasmarket.common.ApiException;
import com.christmasmarket.payment.PaymentDtos.CreateOrderRequest;
import com.fasterxml.jackson.databind.JsonNode;

@Service
public class PaymentService {

    private static final Set<String> PROVIDERS = Set.of("toss", "kakao");

    private final PaymentOrderRepository orders;
    private final TossPaymentsClient toss;
    private final KakaoPayClient kakao;
    private final String frontendUrl;

    public PaymentService(PaymentOrderRepository orders, TossPaymentsClient toss, KakaoPayClient kakao,
            @Value("${app.frontend-url}") String frontendUrl) {
        this.orders = orders;
        this.toss = toss;
        this.kakao = kakao;
        this.frontendUrl = frontendUrl;
    }

    /** 1) 결제 요청 전에 주문과 금액을 서버에 저장 (이 금액으로만 승인해요) */
    public PaymentOrder createOrder(Long userId, CreateOrderRequest r) {
        String provider = r.provider().trim().toLowerCase(Locale.ROOT);
        if (!PROVIDERS.contains(provider)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "지원하지 않는 결제 방식이에요.");
        }
        PaymentOrder o = new PaymentOrder();
        o.setOrderId("CM" + UUID.randomUUID().toString().replace("-", ""));
        o.setUserId(userId);
        o.setOrderName(r.orderName().trim());
        // ※ 학습용: 금액은 프론트가 보낸 값을 그대로 저장해요.
        //   실서비스에서는 서버가 가진 상품 가격표로 금액을 다시 계산해서 비교해야 해요.
        o.setAmount(r.amount());
        o.setProvider(provider);
        if (r.items() != null) {
            String json = r.items().toString();
            if (json.length() <= 20000) {
                o.setItemsJson(json);
            }
        }
        return orders.save(o);
    }

    /** 2-A) 토스페이먼츠: successUrl 로 돌아온 값을 검증하고 승인 */
    public PaymentOrder confirmToss(Long userId, String paymentKey, String orderId, long amount) {
        PaymentOrder o = owned(userId, orderId, "toss");
        if (PaymentOrder.PAID.equals(o.getStatus())) {
            return o; // 새로고침 등으로 다시 들어와도 중복 승인하지 않음
        }
        if (!PaymentOrder.READY.equals(o.getStatus())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "이미 처리된 주문이에요.");
        }
        if (o.getAmount() != amount) {
            // 결제 전에 금액이 바뀐 경우 → 승인하지 않음
            fail(o, "금액 불일치");
            throw new ApiException(HttpStatus.BAD_REQUEST, "결제 금액이 주문 금액과 달라서 승인하지 않았어요.");
        }
        if (!toss.enabled()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE,
                    "토스페이먼츠 시크릿 키(TOSS_SECRET_KEY)가 서버에 설정되지 않았어요.");
        }
        JsonNode res;
        try {
            res = toss.confirm(paymentKey, orderId, o.getAmount()); // 저장해둔 금액으로 승인
        } catch (ApiException e) {
            fail(o, e.getMessage());
            throw e;
        }
        if (!"DONE".equals(res.path("status").asText())) {
            fail(o, "승인 상태: " + res.path("status").asText());
            throw new ApiException(HttpStatus.BAD_GATEWAY, "결제가 완료 상태가 아니에요.");
        }
        o.setStatus(PaymentOrder.PAID);
        o.setPaymentKey(paymentKey);
        o.setPaidAt(LocalDateTime.now());
        return orders.save(o);
    }

    /** 2-B) 카카오페이: 결제 준비 → 결제창 주소 */
    public String readyKakao(Long userId, String orderId, boolean mobile) {
        PaymentOrder o = owned(userId, orderId, "kakao");
        if (!PaymentOrder.READY.equals(o.getStatus())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "이미 처리된 주문이에요.");
        }
        if (!kakao.enabled()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE,
                    "카카오페이 시크릿 키(KAKAOPAY_SECRET_KEY)가 서버에 설정되지 않았어요.");
        }
        JsonNode res = kakao.ready(o.getOrderId(), String.valueOf(userId), o.getOrderName(), o.getAmount(),
                frontendUrl + "/payment/kakao/success",
                frontendUrl + "/payment/kakao/cancel",
                frontendUrl + "/payment/kakao/fail");
        String tid = res.path("tid").asText("");
        String url = res.path(mobile ? "next_redirect_mobile_url" : "next_redirect_pc_url").asText("");
        if (tid.isBlank() || url.isBlank()) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "카카오페이 결제창 주소를 받지 못했어요.");
        }
        o.setKakaoTid(tid);
        orders.save(o);
        return url;
    }

    /** 3-B) 카카오페이: 결제를 마치고 돌아오면(pg_token) 승인 */
    public PaymentOrder approveKakao(Long userId, String orderId, String pgToken) {
        PaymentOrder o;
        if (orderId == null || orderId.isBlank()) {
            o = orders.findFirstByUserIdAndProviderAndStatusOrderByIdDesc(userId, "kakao", PaymentOrder.READY)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "결제 대기 중인 주문을 찾을 수 없어요."));
        } else {
            o = owned(userId, orderId, "kakao");
        }
        if (PaymentOrder.PAID.equals(o.getStatus())) {
            return o;
        }
        if (!PaymentOrder.READY.equals(o.getStatus()) || o.getKakaoTid() == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "승인할 수 없는 주문이에요.");
        }
        try {
            kakao.approve(o.getKakaoTid(), o.getOrderId(), String.valueOf(userId), pgToken);
        } catch (ApiException e) {
            fail(o, e.getMessage());
            throw e;
        }
        o.setStatus(PaymentOrder.PAID);
        o.setPaidAt(LocalDateTime.now());
        return orders.save(o);
    }

    /** 내 주문만 조회 (남의 주문은 '없음' 으로 응답) */
    private PaymentOrder owned(Long userId, String orderId, String provider) {
        PaymentOrder o = orders.findByOrderId(orderId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "주문을 찾을 수 없어요."));
        if (!userId.equals(o.getUserId())) {
            throw new ApiException(HttpStatus.NOT_FOUND, "주문을 찾을 수 없어요.");
        }
        if (!provider.equals(o.getProvider())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "결제 방식이 달라요.");
        }
        return o;
    }

    private void fail(PaymentOrder o, String reason) {
        o.setStatus(PaymentOrder.FAILED);
        o.setFailReason(reason == null ? null : reason.substring(0, Math.min(reason.length(), 300)));
        orders.save(o);
    }
}
