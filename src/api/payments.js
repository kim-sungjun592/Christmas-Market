/* 실제 결제 연동 (토스페이먼츠 + 카카오페이)
   - 결제 요청 전: 서버에 주문/금액 저장 → 결제사 결제창 → 돌아오면 서버가 금액을 검증하고 승인
   - 시크릿 키는 서버에만 있고, 여기에는 공개해도 되는 '클라이언트 키'만 써요. */
import { request } from "./auth";

const env = import.meta.env || {};

/** 기본은 실제 결제 연동(토스페이먼츠/카카오페이 결제창). 개발 중 연습용 가짜 창이 필요하면 VITE_PAYMENT_MODE=mock */
export const PAYMENT_REAL = env.VITE_PAYMENT_MODE !== "mock";
const TOSS_CLIENT_KEY = env.VITE_TOSS_CLIENT_KEY || "";
/** (선택) 실제 연동 대신 모의 결제창을 쓸 결제수단. 예: VITE_MOCK_PROVIDERS=naver (기본: 없음) */
const MOCK_PROVIDERS = (env.VITE_MOCK_PROVIDERS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
/** method: kakao | naver | toss | card */
export const isMockProvider = (method) =>
  !PAYMENT_REAL || MOCK_PROVIDERS.includes(method);
/** 테스트 키로 연동 중인지 (실제 돈이 빠져나가지 않음) */
export const TEST_MODE =
  TOSS_CLIENT_KEY.startsWith("test_") || !TOSS_CLIENT_KEY;

export const isMobile = () =>
  /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || "");

/* ───────── 서버 API ───────── */
export const createOrder = (body) =>
  request("/payments/orders", { method: "POST", body });
export const confirmToss = (body) =>
  request("/payments/toss/confirm", { method: "POST", body });
export const readyKakao = (orderId, mobile) =>
  request("/payments/kakao/ready", {
    method: "POST",
    body: { orderId, mobile },
  });
export const approveKakao = (orderId, pgToken) =>
  request("/payments/kakao/approve", {
    method: "POST",
    body: { orderId: orderId || "", pgToken },
  });

/* ───────── 결제창에서 돌아올 때를 위한 임시 저장 ─────────
   결제사 화면으로 나갔다 오면 페이지가 새로 로드돼서, 주문 정보를 잠깐 저장해둬요. */
const PENDING_KEY = "cm_pending_pay";
export function savePending(data) {
  try {
    localStorage.setItem(PENDING_KEY, JSON.stringify(data));
  } catch {
    /* 저장 실패 시 결제 후 주문 상세만 못 보여줄 뿐, 결제 자체는 서버에 기록돼요 */
  }
}
export function loadPending() {
  try {
    return JSON.parse(localStorage.getItem(PENDING_KEY));
  } catch {
    return null;
  }
}
export function clearPending() {
  localStorage.removeItem(PENDING_KEY);
}

/* ───────── 토스페이먼츠 SDK ───────── */
let sdkPromise = null;
function loadTossSdk() {
  if (window.TossPayments) return Promise.resolve(window.TossPayments);
  if (!sdkPromise) {
    sdkPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://js.tosspayments.com/v2/standard";
      s.async = true;
      s.onload = () =>
        window.TossPayments
          ? resolve(window.TossPayments)
          : reject(new Error("토스페이먼츠 SDK를 불러오지 못했어요."));
      s.onerror = () => {
        sdkPromise = null;
        reject(
          new Error(
            "토스페이먼츠 SDK를 불러오지 못했어요. 네트워크를 확인해주세요.",
          ),
        );
      };
      document.head.appendChild(s);
    });
  }
  return sdkPromise;
}

/** 구매자 식별용 키: 추측할 수 없는 값(UUID)이어야 해서 브라우저마다 랜덤으로 만들어 저장 */
function customerKey() {
  const K = "cm_toss_ck";
  let k = localStorage.getItem(K);
  if (!k) {
    k =
      globalThis.crypto?.randomUUID?.() ??
      Array.from({ length: 32 }, () =>
        Math.floor(Math.random() * 36).toString(36),
      ).join("");
    localStorage.setItem(K, k);
  }
  return k;
}

/** [진단용] 토스 SDK 가 내부적으로 보내는 요청이 거절(4xx/5xx)당했을 때, 그 응답 내용을 잡아서
 *  화면 오류 문구에 같이 보여줘요. (토스가 돌려준 code/message 에는 비밀 값이 없어요) */
function captureTossErrors() {
  const seen = [];
  const isToss = (u) =>
    /tosspayments\.com|toss\.im|payment-parameters/i.test(String(u || ""));
  const short = (u) =>
    String(u || "")
      .split("?")[0]
      .split("/")
      .slice(-2)
      .join("/");
  const origFetch = typeof window.fetch === "function" ? window.fetch : null;
  const XHR = window.XMLHttpRequest;
  const origOpen = XHR?.prototype?.open;
  const origSend = XHR?.prototype?.send;

  if (origFetch) {
    window.fetch = async function (...args) {
      const res = await origFetch.apply(this, args);
      try {
        const url = typeof args[0] === "string" ? args[0] : args[0]?.url;
        if (!res.ok && isToss(url)) {
          res
            .clone()
            .text()
            .then((t) =>
              seen.push(`${res.status} ${short(url)} ${t.slice(0, 200)}`),
            )
            .catch(() => {});
        }
      } catch {
        /* 진단용이라 실패해도 무시 */
      }
      return res;
    };
  }
  if (XHR) {
    XHR.prototype.open = function (method, url, ...rest) {
      this.__tossUrl = url;
      return origOpen.call(this, method, url, ...rest);
    };
    XHR.prototype.send = function (...a) {
      this.addEventListener("loadend", () => {
        try {
          if (this.status >= 400 && isToss(this.__tossUrl)) {
            seen.push(
              `${this.status} ${short(this.__tossUrl)} ${String(this.responseText).slice(0, 200)}`,
            );
          }
        } catch {
          /* 무시 */
        }
      });
      return origSend.apply(this, a);
    };
  }
  return {
    seen,
    restore() {
      if (origFetch) window.fetch = origFetch;
      if (XHR) {
        XHR.prototype.open = origOpen;
        XHR.prototype.send = origSend;
      }
    },
  };
}

/** 토스페이먼츠 결제창 열기. easyPay 가 있으면 해당 간편결제 앱을 바로 열어요 ("토스페이" | "네이버페이") */
export async function requestToss({
  orderId,
  orderName,
  amount,
  easyPay,
  customerName,
  customerEmail,
}) {
  if (!TOSS_CLIENT_KEY) {
    throw new Error(
      "토스페이먼츠 클라이언트 키(VITE_TOSS_CLIENT_KEY)가 설정되지 않았어요.",
    );
  }
  const TossPayments = await loadTossSdk();
  const params = {
    method: "CARD",
    amount: { currency: "KRW", value: amount },
    orderId,
    orderName,
    successUrl: `${window.location.origin}/payment/toss/success`,
    failUrl: `${window.location.origin}/payment/toss/fail`,
    card: easyPay ? { flowMode: "DIRECT", easyPay } : { flowMode: "DEFAULT" },
  };
  if (customerName) params.customerName = customerName;
  // 카카오 로그인 계정의 내부용 이메일(@kakao.local)은 결제사에 보내지 않아요
  if (customerEmail && !customerEmail.endsWith("@kakao.local")) {
    params.customerEmail = customerEmail;
  }
  const cap = captureTossErrors();
  try {
    const payment = TossPayments(TOSS_CLIENT_KEY).payment({
      customerKey: customerKey(),
    });
    await payment.requestPayment(params);
  } catch (e) {
    if (e?.code === "USER_CANCEL" || e?.code === "PAY_PROCESS_CANCELED")
      throw e;
    await new Promise((r) => setTimeout(r, 250)); // 응답 본문을 읽을 시간
    const extra = cap.seen.length
      ? ` · 토스 응답: ${cap.seen.join(" | ").slice(0, 400)}`
      : "";
    // 어떤 키로 요청했는지 앞 8글자(test_ck_ / test_gck 구분용)만 같이 보여줘요. 키 전체는 노출되지 않아요.
    const err = new Error(
      `${e?.message || "결제창을 열지 못했어요."} (${e?.code || "ERROR"} · 사용한 키: ${TOSS_CLIENT_KEY.slice(0, 8)}…${extra})`,
    );
    err.code = e?.code;
    throw err;
  } finally {
    cap.restore();
  }
}

/** 사용자에게 보여줄 에러 문구 */
export function friendlyError(e) {
  if (e?.code === "USER_CANCEL" || e?.code === "PAY_PROCESS_CANCELED") {
    return "결제를 취소했어요.";
  }
  if (e?.status === 404) {
    return "서버에 결제 API가 없어요. 백엔드를 최신 코드로 배포했는지 확인해주세요.";
  }
  if (e?.status === 401) {
    return "로그인이 필요해요. 로그인한 뒤 다시 결제해주세요.";
  }
  return e?.message || "결제를 시작하지 못했어요. 잠시 후 다시 시도해주세요.";
}
