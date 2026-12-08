package com.christmasmarket.payment;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** 결제 주문. 결제 요청 전에 서버가 금액을 저장해두고, 결제사에서 돌아오면 그 금액과 비교해 승인해요. */
@Entity
@Table(name = "payment_orders")
public class PaymentOrder {

    public static final String READY = "READY";
    public static final String PAID = "PAID";
    public static final String FAILED = "FAILED";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** 결제사에 넘기는 주문번호 (6~64자, 영문/숫자/-_=) */
    @Column(name = "order_id", nullable = false, unique = true, length = 64)
    private String orderId;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "order_name", nullable = false, length = 100)
    private String orderName;

    /** 결제 금액 (원) */
    @Column(nullable = false)
    private long amount;

    /** toss | kakao */
    @Column(nullable = false, length = 20)
    private String provider;

    /** READY(결제 전) | PAID(승인 완료) | FAILED(실패) */
    @Column(nullable = false, length = 20)
    private String status = READY;

    /** 토스페이먼츠 paymentKey */
    @Column(name = "payment_key", length = 200)
    private String paymentKey;

    /** 카카오페이 결제 고유번호 */
    @Column(name = "kakao_tid", length = 50)
    private String kakaoTid;

    /** 주문 상품 목록(JSON 문자열, 참고용) */
    @Column(name = "items_json", length = 20000)
    private String itemsJson;

    @Column(name = "fail_reason", length = 300)
    private String failReason;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "paid_at")
    private LocalDateTime paidAt;

    public Long getId() { return id; }
    public String getOrderId() { return orderId; }
    public void setOrderId(String orderId) { this.orderId = orderId; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public String getOrderName() { return orderName; }
    public void setOrderName(String orderName) { this.orderName = orderName; }
    public long getAmount() { return amount; }
    public void setAmount(long amount) { this.amount = amount; }
    public String getProvider() { return provider; }
    public void setProvider(String provider) { this.provider = provider; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getPaymentKey() { return paymentKey; }
    public void setPaymentKey(String paymentKey) { this.paymentKey = paymentKey; }
    public String getKakaoTid() { return kakaoTid; }
    public void setKakaoTid(String kakaoTid) { this.kakaoTid = kakaoTid; }
    public String getItemsJson() { return itemsJson; }
    public void setItemsJson(String itemsJson) { this.itemsJson = itemsJson; }
    public String getFailReason() { return failReason; }
    public void setFailReason(String failReason) { this.failReason = failReason; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getPaidAt() { return paidAt; }
    public void setPaidAt(LocalDateTime paidAt) { this.paidAt = paidAt; }
}
