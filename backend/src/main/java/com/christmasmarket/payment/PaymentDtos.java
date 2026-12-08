package com.christmasmarket.payment;

import com.fasterxml.jackson.databind.JsonNode;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** 결제 API 요청/응답 */
public final class PaymentDtos {
    private PaymentDtos() {}

    public record CreateOrderRequest(
            @NotBlank(message = "주문명을 입력해주세요.")
            @Size(max = 100, message = "주문명은 100자 이하여야 해요.")
            String orderName,

            @Min(value = 100, message = "결제 금액은 100원 이상이어야 해요.")
            @Max(value = 10_000_000, message = "결제 금액이 너무 커요.")
            long amount,

            @NotBlank(message = "결제 방식을 선택해주세요.")
            String provider,

            JsonNode items) {}

    public record OrderResponse(String orderId, long amount, String orderName) {}

    public record TossConfirmRequest(
            @NotBlank(message = "paymentKey 가 없어요.") String paymentKey,
            @NotBlank(message = "orderId 가 없어요.") String orderId,
            @Min(value = 1, message = "금액이 올바르지 않아요.") long amount) {}

    public record KakaoReadyRequest(
            @NotBlank(message = "orderId 가 없어요.") String orderId,
            boolean mobile) {}

    public record KakaoReadyResponse(String redirectUrl) {}

    /** orderId 는 비어 있으면 가장 최근 결제 대기 주문을 사용해요 */
    public record KakaoApproveRequest(
            String orderId,
            @NotBlank(message = "pg_token 이 없어요.") String pgToken) {}

    public record PaidResponse(String orderId, long amount, String provider, String status) {
        public static PaidResponse from(PaymentOrder o) {
            return new PaidResponse(o.getOrderId(), o.getAmount(), o.getProvider(), o.getStatus());
        }
    }
}
