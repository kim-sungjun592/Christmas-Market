import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Delete as BackspaceIcon, Lock, X } from "lucide-react";
import "./MockPay.css";

/* 카카오페이 · 네이버페이 · 토스페이 "모의" 결제창
   실제 결제는 일어나지 않고, 승인 흐름(확인 → 비밀번호 → 승인 → 완료)만 흉내 내요.
   진짜 결제 연동은 각 사의 가맹점 계약과 서버 승인 처리가 필요해요. */
const PROVIDERS = {
  kakao: {
    name: "카카오페이",
    source: "카카오페이머니",
    cls: "is-kakao",
    pw: "결제 비밀번호",
  },
  naver: {
    name: "네이버페이",
    source: "네이버페이 포인트 · 등록 카드",
    cls: "is-naver",
    pw: "결제 비밀번호",
  },
  toss: {
    name: "토스페이",
    source: "토스머니 · 등록 계좌",
    cls: "is-toss",
    pw: "토스 비밀번호",
  },
};
const PIN_LEN = 6;

const won = (n) => `${Math.round(n).toLocaleString("ko-KR")}원`;

function shuffled() {
  const a = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function MockPay({
  provider = "kakao",
  amount,
  orderName,
  onCancel,
  onSuccess,
}) {
  const p = PROVIDERS[provider] || PROVIDERS.kakao;
  const [step, setStep] = useState("confirm"); // confirm | pin | wait | done
  const [pin, setPin] = useState("");
  const keys = useMemo(shuffled, []); // 실제 앱처럼 숫자 배열을 섞어서 보여줌
  const timers = useRef([]);
  const sheetRef = useRef(null);

  const canCancel = step === "confirm" || step === "pin";
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));

  // 열려 있는 동안 배경 스크롤 잠금 + 포커스
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    sheetRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
      timers.current.forEach(clearTimeout);
    };
  }, []);

  const addDigit = (d) => {
    if (step !== "pin" || pin.length >= PIN_LEN) return;
    const next = pin + d;
    setPin(next);
    if (next.length === PIN_LEN) {
      setStep("wait"); // 승인 처리 중
      later(() => setStep("done"), 1200);
      later(() => onSuccess?.(), 2100);
    }
  };
  const delDigit = () => setPin((v) => v.slice(0, -1));

  // 키보드: 숫자 입력 / 지우기 / Esc 취소
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && canCancel) return onCancel?.();
      if (step !== "pin") return;
      if (/^\d$/.test(e.key)) addDigit(e.key);
      else if (e.key === "Backspace") delDigit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div
      className="mp-overlay"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && canCancel) onCancel?.();
      }}
    >
      <div
        ref={sheetRef}
        tabIndex={-1}
        className={`mp-sheet ${p.cls}`}
        role="dialog"
        aria-modal="true"
        aria-label={`${p.name} 결제`}
      >
        <header className="mp-head">
          <b>{p.name}</b>
          {canCancel && (
            <button
              type="button"
              className="mp-x"
              onClick={onCancel}
              aria-label="결제 취소"
            >
              <X size={18} />
            </button>
          )}
        </header>
        <p className="mp-test">테스트 결제 · 실제로 결제되지 않아요</p>

        {step === "confirm" && (
          <div className="mp-body">
            <dl className="mp-info">
              <div>
                <dt>가맹점</dt>
                <dd>크리스마스 마켓</dd>
              </div>
              <div>
                <dt>상품명</dt>
                <dd>{orderName}</dd>
              </div>
              <div>
                <dt>결제 수단</dt>
                <dd>{p.source}</dd>
              </div>
            </dl>
            <p className="mp-amount">
              <span>결제 금액</span>
              <b>{won(amount)}</b>
            </p>
            <button
              type="button"
              className="mp-main"
              onClick={() => setStep("pin")}
            >
              {won(amount)} 결제하기
            </button>
            <button type="button" className="mp-sub" onClick={onCancel}>
              취소
            </button>
          </div>
        )}

        {step === "pin" && (
          <div className="mp-body">
            <p className="mp-title">
              <Lock size={14} /> {p.pw} {PIN_LEN}자리를 입력해주세요
            </p>
            <p className="mp-hint">
              테스트용이라 숫자 아무거나 {PIN_LEN}자리를 누르면 돼요
            </p>
            <div className="mp-dots" aria-label={`${pin.length}자리 입력됨`}>
              {Array.from({ length: PIN_LEN }, (_, i) => (
                <i key={i} className={i < pin.length ? "is-on" : ""} />
              ))}
            </div>
            <div className="mp-pad">
              {keys.slice(0, 9).map((d) => (
                <button key={d} type="button" onClick={() => addDigit(d)}>
                  {d}
                </button>
              ))}
              <button
                type="button"
                className="is-fn"
                onClick={() => setPin("")}
              >
                전체삭제
              </button>
              <button type="button" onClick={() => addDigit(keys[9])}>
                {keys[9]}
              </button>
              <button
                type="button"
                className="is-fn"
                onClick={delDigit}
                aria-label="한 칸 지우기"
              >
                <BackspaceIcon size={20} />
              </button>
            </div>
          </div>
        )}

        {step === "wait" && (
          <div className="mp-body mp-center" role="status">
            <span className="mp-spin" aria-hidden="true" />
            <p className="mp-title">결제를 승인하고 있어요…</p>
          </div>
        )}

        {step === "done" && (
          <div className="mp-body mp-center" role="status">
            <span className="mp-check" aria-hidden="true">
              <Check size={30} />
            </span>
            <p className="mp-title">결제가 완료됐어요</p>
            <p className="mp-hint">{won(amount)}</p>
          </div>
        )}
      </div>
    </div>
  );
}
