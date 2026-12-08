package com.christmasmarket.payment;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.christmasmarket.auth.SessionAuth;
import com.christmasmarket.payment.PaymentDtos.CreateOrderRequest;
import com.christmasmarket.payment.PaymentDtos.KakaoApproveRequest;
import com.christmasmarket.payment.PaymentDtos.KakaoReadyRequest;
import com.christmasmarket.payment.PaymentDtos.KakaoReadyResponse;
import com.christmasmarket.payment.PaymentDtos.OrderResponse;
import com.christmasmarket.payment.PaymentDtos.PaidResponse;
import com.christmasmarket.payment.PaymentDtos.TossConfirmRequest;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

/** 결제 API. 모두 로그인한 사용자만 호출할 수 있어요. */
@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService payments;
    private final SessionAuth session;

    public PaymentController(PaymentService payments, SessionAuth session) {
        this.payments = payments;
        this.session = session;
    }

    /** 결제 요청 전: 주문번호 발급 + 금액 저장 */
    @PostMapping("/orders")
    public ResponseEntity<OrderResponse> create(@Valid @RequestBody CreateOrderRequest r, HttpServletRequest req) {
        PaymentOrder o = payments.createOrder(session.requireUserId(req), r);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new OrderResponse(o.getOrderId(), o.getAmount(), o.getOrderName()));
    }

    /** 토스페이먼츠: 결제 승인 */
    @PostMapping("/toss/confirm")
    public PaidResponse confirmToss(@Valid @RequestBody TossConfirmRequest r, HttpServletRequest req) {
        return PaidResponse.from(
                payments.confirmToss(session.requireUserId(req), r.paymentKey(), r.orderId(), r.amount()));
    }

    /** 카카오페이: 결제 준비 → 결제창 주소 */
    @PostMapping("/kakao/ready")
    public KakaoReadyResponse readyKakao(@Valid @RequestBody KakaoReadyRequest r, HttpServletRequest req) {
        return new KakaoReadyResponse(payments.readyKakao(session.requireUserId(req), r.orderId(), r.mobile()));
    }

    /** 카카오페이: 결제 승인 */
    @PostMapping("/kakao/approve")
    public PaidResponse approveKakao(@Valid @RequestBody KakaoApproveRequest r, HttpServletRequest req) {
        return PaidResponse.from(
                payments.approveKakao(session.requireUserId(req), r.orderId(), r.pgToken()));
    }
}
