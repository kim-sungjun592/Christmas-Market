/* 결제사 화면에서 우리 사이트로 돌아왔을 때(/payment/...) 처리
   - 토스페이먼츠: /payment/toss/success?paymentKey&orderId&amount , /payment/toss/fail?code&message
   - 카카오페이  : /payment/kakao/success?pg_token , /payment/kakao/cancel , /payment/kakao/fail
   결과: { status: "paid", order, pending } | { status: "error", message } | null(결제 복귀 아님) */
import * as pay from "./payments";

const error = (message) => ({ status: "error", message });

function paid(orderId) {
  const pending = pay.loadPending();
  pay.clearPending();
  if (pending && (!orderId || pending.orderId === orderId)) {
    return {
      status: "paid",
      pending,
      order: { ...pending.order, no: pending.orderId, at: Date.now() },
    };
  }
  // 결제는 서버에 승인됐는데 주문 정보 임시 저장이 사라진 경우
  return { status: "paid", pending: null, order: null };
}

export async function processPaymentReturn(loc = window.location) {
  const path = loc.pathname;
  if (!path.startsWith("/payment/")) return null;
  const q = new URLSearchParams(loc.search);

  try {
    if (path === "/payment/toss/success") {
      const paymentKey = q.get("paymentKey");
      const orderId = q.get("orderId");
      const amount = Number(q.get("amount"));
      if (!paymentKey || !orderId || !amount)
        return error("결제 정보가 올바르지 않아요.");
      // 서버가 저장해둔 주문 금액과 비교한 뒤 승인해요
      await pay.confirmToss({ paymentKey, orderId, amount });
      return paid(orderId);
    }

    if (path === "/payment/toss/fail") {
      pay.clearPending();
      const code = q.get("code");
      if (code === "PAY_PROCESS_CANCELED" || code === "USER_CANCEL") {
        return error("결제를 취소했어요.");
      }
      return error(q.get("message") || "결제에 실패했어요. 다시 시도해주세요.");
    }

    if (path === "/payment/kakao/success") {
      const pgToken = q.get("pg_token");
      if (!pgToken) return error("카카오페이 결제 정보가 올바르지 않아요.");
      const pending = pay.loadPending();
      await pay.approveKakao(pending?.orderId, pgToken);
      return paid(pending?.orderId);
    }

    if (path === "/payment/kakao/cancel") {
      pay.clearPending();
      return error("카카오페이 결제를 취소했어요.");
    }
    if (path === "/payment/kakao/fail") {
      pay.clearPending();
      return error("카카오페이 결제에 실패했어요. 다시 시도해주세요.");
    }
  } catch (e) {
    return error(e?.message || "결제 승인에 실패했어요.");
  }
  return null;
}
