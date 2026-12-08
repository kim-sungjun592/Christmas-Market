package com.christmasmarket.payment;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface PaymentOrderRepository extends JpaRepository<PaymentOrder, Long> {
    Optional<PaymentOrder> findByOrderId(String orderId);

    /** 카카오페이는 결제 후 돌아올 때 주문번호가 안 오므로, 가장 최근 결제 대기 주문을 찾는 용도 */
    Optional<PaymentOrder> findFirstByUserIdAndProviderAndStatusOrderByIdDesc(
            Long userId, String provider, String status);
}
