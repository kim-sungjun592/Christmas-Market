import { useEffect, useRef, useState } from "react";
import {
  Check,
  Clock,
  CreditCard,
  Gift,
  Leaf,
  Lock,
  MessageCircle,
  Minus,
  Package,
  Phone,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Star,
  Ticket,
  Truck,
} from "lucide-react";
import "./ProductCheckout.css";
import MockPay from "./MockPay";
import * as payApi from "./api/payments";

/* ───────── 설정값 (여기만 바꾸면 금액 규칙이 바뀜) ───────── */
const SEASON_RATE = 0.2; // 홀리데이 시즌 할인율 (0으로 두면 할인 없음)
const FREE_SHIP_FROM = 50000; // 할인 후 금액이 이 이상이면 배송비 무료
const SHIP_FEE = 3000;
const SIGNATURE_PACK_ORIG = 3000; // 시그니처 포장 정상가 (무료 프로모션 표시용)
const MAX_QTY = 20;
const MSG_MAX = 100;
const HOLD_SEC = 15 * 60; // 주문서 유효시간

const COUPONS = [
  {
    id: "welcome15",
    label: "크리스마스 웰컴 15% 쿠폰",
    calc: (b) => Math.min(Math.floor(b * 0.15), 30000),
  },
  {
    id: "santa5",
    label: "시크릿 산타 5,000원 쿠폰 (3만원 이상)",
    calc: (b) => (b >= 30000 ? 5000 : 0),
  },
  { id: "none", label: "쿠폰 사용 안 함", calc: () => 0 },
];
const EASY_PAYS = [
  { key: "kakao", label: "kakaopay", sub: "카카오페이" },
  { key: "naver", label: "N Pay", sub: "네이버페이" },
  { key: "toss", label: "toss pay", sub: "토스페이" },
];
const MEMOS = [
  "크리스마스 이브(12/24)까지 안전 도착 부탁드려요",
  "문 앞에 놓아주세요",
  "경비실에 맡겨주세요",
  "배송 전 연락 부탁드려요",
  "직접 입력",
];

const won = (n) => `${Math.round(n).toLocaleString("ko-KR")}원`;
const load = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? d;
  } catch {
    return d;
  }
};
const fmtPhone = (v) => {
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 3) return d;
  if (d.length <= 7) return `${d.slice(0, 3)}-${d.slice(3)}`;
  return `${d.slice(0, 3)}-${d.slice(3, d.length - 4)}-${d.slice(-4)}`;
};
const fmtCard = (v) =>
  v
    .replace(/\D/g, "")
    .slice(0, 16)
    .replace(/(.{4})/g, "$1 ")
    .trim();
const fmtExp = (v) => {
  const d = v.replace(/\D/g, "").slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
};
const mmss = (s) =>
  `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

/* 마이페이지와 같은 규칙: 가입 5,000P + 결제 1% 적립 + 후기 500P − 사용분 */
const getMileage = () => {
  const orders = load("cm_orders", []).filter((o) => o && !o.canceled);
  const reviews = load("cm_reviews", []).length;
  return (
    5000 +
    orders.reduce(
      (s, o) =>
        s +
        Math.floor((Number(o.total) || 0) * 0.01) -
        (Number(o.usedPoint) || 0),
      0,
    ) +
    reviews * 500
  );
};

const getDefaultAddr = () => {
  const list = load("cm_addresses", []);
  return list.find((a) => a.isDefault) || list[0] || null;
};

/* 다음(카카오) 우편번호 검색 */
const openPostcode = (onDone) => {
  const run = () =>
    new window.daum.Postcode({
      oncomplete: (d) => onDone(d.zonecode, d.roadAddress || d.address),
    }).open();
  if (window.daum?.Postcode) return run();
  const s = document.createElement("script");
  s.src = "https://t1.daumcdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js";
  s.onload = run;
  s.onerror = () =>
    alert("주소 검색을 불러오지 못했어요. 주소를 직접 입력해주세요.");
  document.head.appendChild(s);
};

/* 단일 상품(item) 또는 장바구니 여러 상품(items)을 주문 줄(lines)로 통일 */
const toLines = (items, item) =>
  (items?.length ? items : item ? [item] : []).map((i) => ({
    ...i,
    qty: Math.min(MAX_QTY, Math.max(1, Number(i.qty) || 1)),
  }));

export default function ProductCheckout({
  item,
  items,
  user,
  onClose,
  onRequireLogin,
  onPaid,
  onContinue,
  onHome,
  onMyPage,
  fromCart, // 장바구니 결제인지 (결제 후 장바구니 정리용)
  doneOrder, // 결제사에서 돌아온 직후 바로 '주문 완료' 화면을 보여줄 때
}) {
  const [lines, setLines] = useState(() => toLines(items, item));
  const [failedImgs, setFailedImgs] = useState({});
  const [tab, setTab] = useState("basic"); // basic | new | gift
  const [f, setF] = useState({
    name: user?.name ?? "",
    phone: "",
    zip: "",
    addr: "",
    addr2: "",
    memo: MEMOS[0],
  });
  const [memoCustom, setMemoCustom] = useState("");
  const [pack, setPack] = useState("signature"); // signature | craft
  const [giftMsg, setGiftMsg] = useState("");
  const [coupon, setCoupon] = useState("welcome15");
  const [mileage] = useState(getMileage);
  const [pointStr, setPointStr] = useState("");
  const [method, setMethod] = useState("kakao"); // kakao|naver|toss|card
  const [card, setCard] = useState({ no: "", exp: "", cvc: "" });
  const [sheet, setSheet] = useState(false); // 카카오/네이버/토스 모의 결제창
  const [agree, setAgree] = useState({ terms: false, privacy: false });
  const [left, setLeft] = useState(HOLD_SEC);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(doneOrder || null);
  const timer = useRef(null);

  // 기본 배송지 탭이면 저장된 기본 배송지를 채워줌 (없으면 이름만)
  useEffect(() => {
    if (tab === "basic") {
      const a = getDefaultAddr();
      setF((p) => ({
        ...p,
        name: a?.receiver || user?.name || p.name,
        phone: a?.phone || user?.phone || p.phone,
        addr: a?.addr || p.addr,
      }));
    } else if (tab === "new") {
      setF((p) => ({
        ...p,
        name: user?.name || "",
        phone: "",
        zip: "",
        addr: "",
        addr2: "",
      }));
    } else {
      setF((p) => ({
        ...p,
        name: "",
        phone: "",
        zip: "",
        addr: "",
        addr2: "",
      }));
    }
  }, [tab, user]);

  useEffect(() => {
    window.history.pushState({ modal: "checkout" }, "");
    const handlePopState = () => onClose?.();
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [onClose]);

  // 주문서 유효시간 카운트다운
  useEffect(() => {
    if (done) return;
    const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [done]);
  useEffect(() => () => clearTimeout(timer.current), []);

  /* ───── 금액 계산 (입력할 때마다 실시간 반영) ───── */
  const qty = lines.reduce((s, l) => s + l.qty, 0); // 총 수량
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const season = lines.reduce(
    (s, l) => s + Math.floor(l.price * l.qty * SEASON_RATE),
    0,
  );
  const afterSeason = subtotal - season;
  const cp = COUPONS.find((c) => c.id === coupon) || COUPONS[2];
  const couponOff = Math.min(cp.calc(afterSeason), afterSeason);
  const shipping = afterSeason >= FREE_SHIP_FROM ? 0 : SHIP_FEE;
  const payable = afterSeason - couponOff + shipping;
  const maxPoint =
    mileage >= 1000 ? Math.min(mileage, Math.floor(payable / 10) * 10) : 0;
  const usePoint = Math.max(
    0,
    Math.min(Math.floor((Number(pointStr) || 0) / 10) * 10, maxPoint),
  );
  const finalPay = payable - usePoint;
  const earn = Math.floor(finalPay * 0.01);
  const expired = left <= 0;
  const allAgree = agree.terms && agree.privacy;

  const setField =
    (k, fn = (v) => v) =>
    (e) =>
      setF((p) => ({ ...p, [k]: fn(e.target.value) }));
  const setCardField =
    (k, fn = (v) => v) =>
    (e) =>
      setCard((p) => ({ ...p, [k]: fn(e.target.value) }));
  const changeQty = (id, d) =>
    setLines((ls) =>
      ls.map((l) =>
        l.id === id
          ? { ...l, qty: Math.min(MAX_QTY, Math.max(1, l.qty + d)) }
          : l,
      ),
    );

  const methodGroup = method === "card" ? "card" : "easy";
  // 실제 결제 연동(토스페이먼츠/카카오페이) 사용 여부. 키가 없으면 기존처럼 모의 결제로 동작해요.
  const realPay = !payApi.isMockProvider(method);

  const pay = (e) => {
    e.preventDefault();
    if (busy) return;
    setErr("");
    if (!user) return onRequireLogin?.();
    if (expired)
      return setErr("주문서 유효시간이 지났어요. 시간을 연장해주세요.");
    if (!f.name.trim()) return setErr("받는 분 성함을 입력해주세요.");
    if (!/^01\d-\d{3,4}-\d{4}$/.test(f.phone))
      return setErr("휴대폰 번호를 확인해주세요. (예: 010-1234-5678)");
    if (!f.addr.trim()) return setErr("배송 주소를 입력해주세요.");
    if (method === "card" && !realPay) {
      if (card.no.replace(/\s/g, "").length !== 16)
        return setErr("카드번호 16자리를 입력해주세요.");
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(card.exp))
        return setErr("유효기간은 MM/YY 형식이에요.");
      if (!/^\d{3}$/.test(card.cvc)) return setErr("CVC 3자리를 입력해주세요.");
    }
    if (!allAgree) return setErr("필수 약관에 모두 동의해주세요.");

    if (realPay) {
      startRealPay();
      return;
    }
    if (methodGroup === "easy") {
      setSheet(true); // 카카오페이·네이버페이·토스페이 모의 결제창을 띄움
      return;
    }
    setBusy(true);
    timer.current = setTimeout(finishOrder, 1300);
  };

  // 주문 객체 (주문번호를 넘기면 그 번호로, 아니면 임시 번호로)
  const buildOrder = (orderNo) => {
    const order = {
      no: orderNo || "NM" + Date.now().toString().slice(-8),
      total: finalPay,
      qty,
      name:
        lines.length > 1
          ? `${lines[0].name} 외 ${lines.length - 1}건`
          : lines[0]?.name || "",
      img: lines[0]?.img,
      items: lines.map((l) => ({
        id: l.id,
        name: l.name,
        price: l.price,
        img: l.img,
        qty: l.qty,
      })),
      method: methodGroup,
      easy: methodGroup === "easy" ? method : undefined,
      wrap: pack === "signature",
      pack,
      giftMsg: giftMsg.trim(),
      usedPoint: usePoint,
      coupon: couponOff > 0 ? cp.label : "",
      couponOff,
      at: Date.now(),
      recv: f.name.trim(),
      addr: `${f.zip ? `(${f.zip}) ` : ""}${f.addr.trim()} ${f.addr2.trim()}`.trim(),
      memo: f.memo === "직접 입력" ? memoCustom : f.memo,
    };
    return order;
  };

  // 결제창에서 뒤로가기로 돌아오면 '결제 처리 중' 상태를 풀어줘요
  useEffect(() => {
    const onShow = (e) => e.persisted && setBusy(false);
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  // 결제가 승인되면 주문을 확정하고 완료 화면으로 (모의 결제 / 카드 모의)
  const finishOrder = () => {
    const order = buildOrder();
    onPaid?.(order);
    setDone(order);
    setBusy(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
    setSheet(false);
  };

  // ── 실제 결제: 서버에 주문/금액 저장 → 결제사 결제창 → (돌아오면 App 에서 서버 승인) ──
  const startRealPay = async () => {
    setBusy(true);
    const provider = method === "kakao" ? "kakao" : "toss";
    const orderName = (
      lines.length > 1
        ? `${lines[0].name} 외 ${lines.length - 1}건`
        : lines[0]?.name || "주문"
    ).slice(0, 100);
    const snapshot = lines.map((l) => ({
      id: l.id,
      name: l.name,
      price: l.price,
      img: l.img,
      qty: l.qty,
      cat: l.cat,
      desc: l.desc,
    }));
    try {
      const created = await payApi.createOrder({
        orderName,
        amount: Math.round(finalPay),
        provider,
        items: snapshot,
      });
      // 결제사 화면에 다녀오면 페이지가 새로 로드되니, 주문 정보를 잠깐 저장해둬요
      payApi.savePending({
        orderId: created.orderId,
        provider,
        order: buildOrder(created.orderId),
        items: snapshot,
        fromCart: !!fromCart,
      });
      if (provider === "kakao") {
        const r = await payApi.readyKakao(created.orderId, payApi.isMobile());
        window.location.href = r.redirectUrl;
        return;
      }
      await payApi.requestToss({
        orderId: created.orderId,
        orderName: created.orderName,
        amount: created.amount,
        easyPay: { toss: "토스페이", naver: "네이버페이" }[method],
        customerName: f.name.trim(),
        customerEmail: user?.email,
      });
      // 성공하면 결제사가 successUrl 로 이동시켜요 (여기서 더 할 일 없음)
    } catch (e) {
      payApi.clearPending();
      setBusy(false);
      setErr(payApi.friendlyError(e));
    }
  };

  const methodLabel = {
    card: "신용·체크카드",
    easy: "간편결제",
  };
  const easyName = (k) => EASY_PAYS.find((x) => x.key === k)?.sub;

  const Steps = ({ now }) => (
    <ol className="co-steps" aria-label="주문 단계">
      {["장바구니", "주문 / 결제", "주문완료"].map((l, i) => (
        <li
          key={l}
          className={i + 1 === now ? "is-on" : i + 1 < now ? "is-done" : ""}
        >
          <span>{String(i + 1).padStart(2, "0")}</span> {l}
        </li>
      ))}
    </ol>
  );

  /* ───── 주문 완료 ───── */
  if (done) {
    return (
      <div className="co-page">
        <div className="co-wrap">
          <div className="co-top">
            <nav className="co-crumb">
              HOLIDAY MARKET &gt; CART &gt; <b>주문 완료</b>
            </nav>
            <Steps now={3} />
          </div>
          <section className="co-done" aria-live="polite">
            <div className="co-done-icon">
              <Check size={34} />
            </div>
            <p className="co-eyebrow">MERRY CHRISTMAS</p>
            <h1>주문이 완료됐어요!</h1>
            <p className="co-done-sub">
              따뜻한 겨울 선물이 곧 출발해요. 🎄 배송 현황은 마이페이지에서
              실시간으로 볼 수 있어요.
            </p>
            <div className="co-done-box">
              <div>
                <span>주문번호</span>
                <b>{done.no}</b>
              </div>
              <div>
                <span>주문상품</span>
                <b>
                  {done.items?.length > 1
                    ? `${done.name} (총 ${done.qty}점)`
                    : `${done.name} × ${done.qty}`}
                </b>
              </div>
              <div>
                <span>포장</span>
                <b>
                  {done.pack === "signature"
                    ? "시그니처 레드 리본 & 틴케이스"
                    : "내추럴 크라프트 패키지"}
                </b>
              </div>
              <div>
                <span>결제수단</span>
                <b>
                  {done.method === "easy"
                    ? easyName(done.easy) || methodLabel.easy
                    : methodLabel[done.method]}
                </b>
              </div>
              <div>
                <span>배송지</span>
                <b>{done.addr}</b>
              </div>
              {done.usedPoint > 0 && (
                <div>
                  <span>마일리지 사용</span>
                  <b>-{done.usedPoint.toLocaleString("ko-KR")}P</b>
                </div>
              )}
              <div className="co-done-total">
                <span>결제금액</span>
                <b>{won(done.total)}</b>
              </div>
            </div>
            <div className="co-done-actions">
              <button type="button" className="co-ghost" onClick={onHome}>
                홈으로
              </button>
              <button type="button" className="co-ghost" onClick={onContinue}>
                계속 쇼핑하기
              </button>
              <button
                type="button"
                className="co-pay"
                onClick={onMyPage || onHome}
              >
                <Truck size={16} /> 배송 현황 보기
              </button>
            </div>
          </section>
        </div>
      </div>
    );
  }

  /* ───── 결제 폼 ───── */
  return (
    <div className="co-page">
      <div className="co-wrap">
        <div className="co-top">
          <nav className="co-crumb">
            HOLIDAY MARKET &gt;{" "}
            <button type="button" onClick={onClose}>
              CART
            </button>{" "}
            &gt; <b>주문 및 결제</b>
          </nav>
          <Steps now={2} />
        </div>

        <div className="co-titlebar">
          <div>
            <p className="co-eyebrow">CHRISTMAS MARKET FESTIVE HEARTH</p>
            <h1>주문 / 결제하기</h1>
          </div>
          <span className={"co-timer" + (expired ? " is-out" : "")}>
            <i /> 주문서 유효시간: <b>{mmss(left)}</b>
            {expired && (
              <button type="button" onClick={() => setLeft(HOLD_SEC)}>
                연장
              </button>
            )}
          </span>
        </div>

        <form className="co-grid" onSubmit={pay} noValidate>
          <div className="co-main">
            {/* 01 배송지 */}
            <section className="co-card">
              <header className="co-card-head">
                <h2>
                  <span className="co-no">01</span> 배송지 정보
                </h2>
                <em className="co-tag">안심 우체국 택배 발송</em>
              </header>
              <div className="co-tabs" role="tablist">
                {[
                  ["basic", "기본 배송지"],
                  ["new", "새 배송지 입력"],
                  ["gift", "선물로 직접 보내기"],
                ].map(([k, l]) => (
                  <button
                    key={k}
                    type="button"
                    role="tab"
                    aria-selected={tab === k}
                    className={
                      (tab === k ? "is-on" : "") +
                      (k === "gift" ? " is-gift" : "")
                    }
                    onClick={() => setTab(k)}
                  >
                    {k === "gift" && <Gift size={13} />} {l}
                  </button>
                ))}
              </div>
              <div className="co-row2">
                <label className="co-field">
                  {tab === "gift" ? "선물 받는 분 성함" : "받는 분 성함"}
                  <input
                    value={f.name}
                    onChange={setField("name")}
                    placeholder="이름"
                    autoComplete="name"
                  />
                </label>
                <label className="co-field">
                  휴대폰 번호
                  <input
                    inputMode="numeric"
                    value={f.phone}
                    onChange={setField("phone", fmtPhone)}
                    placeholder="010-0000-0000"
                    autoComplete="tel"
                  />
                </label>
              </div>
              <div className="co-field">
                배송 주소
                <div className="co-zip">
                  <input
                    inputMode="numeric"
                    maxLength={5}
                    value={f.zip}
                    onChange={setField("zip", (v) => v.replace(/\D/g, ""))}
                    placeholder="우편번호"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      openPostcode((zip, addr) =>
                        setF((p) => ({ ...p, zip, addr })),
                      )
                    }
                  >
                    <Search size={14} /> 주소 검색
                  </button>
                </div>
                <input
                  value={f.addr}
                  onChange={setField("addr")}
                  placeholder="도로명 주소"
                  autoComplete="street-address"
                />
                <input
                  value={f.addr2}
                  onChange={setField("addr2")}
                  placeholder="상세 주소 (동·호수 등)"
                />
              </div>
              <label className="co-field">
                배송 요청사항
                <select value={f.memo} onChange={setField("memo")}>
                  {MEMOS.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
                {f.memo === "직접 입력" && (
                  <input
                    value={memoCustom}
                    onChange={(e) => setMemoCustom(e.target.value)}
                    placeholder="요청사항을 입력하세요"
                  />
                )}
              </label>
            </section>

            {/* 02 기프트 & 메시지 */}
            <section className="co-card">
              <header className="co-card-head">
                <div>
                  <h2>
                    <span className="co-no is-red">02</span> 홀리데이 스페셜
                    기프트 &amp; 메시지
                  </h2>
                  <p className="co-sub">
                    12월 한정 시즌 프로모션: 틴케이스 + 금박 리본 패키지 전용
                    무료 증정
                  </p>
                </div>
                <Gift size={20} className="co-head-ico" />
              </header>
              <div className="co-packs" role="radiogroup">
                <button
                  type="button"
                  role="radio"
                  aria-checked={pack === "signature"}
                  className={pack === "signature" ? "is-on" : ""}
                  onClick={() => setPack("signature")}
                >
                  <b>
                    <Package size={14} /> 시그니처 레드 리본 &amp; 틴케이스{" "}
                    <i className="co-free">
                      무료 (+{won(SIGNATURE_PACK_ORIG)} 할인)
                    </i>
                  </b>
                  <small>
                    크리스마스 마켓 한정 메탈릭 틴케이스, 앤틱 솔방울 오너먼트,
                    친환경 벨벳 리본 포장
                  </small>
                  <span className="co-best">Best Choice</span>
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={pack === "craft"}
                  className={pack === "craft" ? "is-on" : ""}
                  onClick={() => setPack("craft")}
                >
                  <b>
                    <Leaf size={14} /> 내추럴 크라프트 친환경 패키지{" "}
                    <i className="co-free is-plain">무료</i>
                  </b>
                  <small>
                    재활용 종이 노끈과 무표백 종이 완충재를 사용한 미니멀 에코
                    홀리데이 패키징
                  </small>
                </button>
              </div>
              <label className="co-field">
                크리스마스 손편지 카드 작성 (골드박 카드 인쇄)
                <div className="co-msg">
                  <textarea
                    rows={4}
                    maxLength={MSG_MAX}
                    value={giftMsg}
                    onChange={(e) => setGiftMsg(e.target.value)}
                    placeholder="메리 크리스마스! 올 한 해 정말 고생 많았어요. 따뜻하고 포근한 연말 보내길 바랄게요."
                  />
                  <span className="co-count">
                    {giftMsg.length}/{MSG_MAX}자
                  </span>
                </div>
              </label>
              <p className="co-note">
                ✦ 카드 작성 시 눈꽃 금박 엠보싱 전용 붓투에 캘리그라피 서체로
                출력 동봉됩니다.
              </p>
            </section>

            {/* 03 주문 상품 */}
            <section className="co-card">
              <header className="co-card-head">
                <h2>
                  <span className="co-no">03</span> 주문 상품 확인 (총 {qty}점)
                </h2>
                <em className="co-tag is-green">정품 · 안심 검수 완료</em>
              </header>
              <div style={{ display: "grid", gap: 10 }}>
                {lines.map((l) => {
                  const lineSub = l.price * l.qty;
                  const lineSeason = Math.floor(lineSub * SEASON_RATE);
                  return (
                    <div className="co-item" key={l.id}>
                      <div className="co-item-img">
                        {l.img && !failedImgs[l.id] ? (
                          <img
                            src={l.img}
                            alt={l.name}
                            onError={() =>
                              setFailedImgs((p) => ({ ...p, [l.id]: true }))
                            }
                          />
                        ) : (
                          <Gift size={28} />
                        )}
                      </div>
                      <div className="co-item-info">
                        <p className="co-badges">
                          {l.cat && <span className="b-gold">{l.cat}</span>}
                          {SEASON_RATE > 0 && (
                            <span className="b-red">
                              {Math.round(SEASON_RATE * 100)}% SALE
                            </span>
                          )}
                        </p>
                        <h3>{l.name}</h3>
                        {l.desc && <p className="co-item-desc">{l.desc}</p>}
                        <div className="co-qty" aria-label="수량">
                          <button
                            type="button"
                            onClick={() => changeQty(l.id, -1)}
                            disabled={l.qty <= 1}
                            aria-label="수량 줄이기"
                          >
                            <Minus size={14} />
                          </button>
                          <span>{l.qty}</span>
                          <button
                            type="button"
                            onClick={() => changeQty(l.id, 1)}
                            disabled={l.qty >= MAX_QTY}
                            aria-label="수량 늘리기"
                          >
                            <Plus size={14} />
                          </button>
                        </div>
                      </div>
                      <div className="co-item-price">
                        {lineSeason > 0 && <del>{won(lineSub)}</del>}
                        <strong>{won(lineSub - lineSeason)}</strong>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="co-free-gift">
                <span className="co-free-ico">
                  <Gift size={18} />
                </span>
                <p>
                  <b>사은품</b> [홀리데이 스페셜] 시크릿 산타 웰컴 진저쿠키 키링
                  &amp; 트리 오너먼트
                  <small>첫 주문 고객 전원 증정 한정판 핸드메이드 소품</small>
                </p>
                <em>0원 증정</em>
              </div>
            </section>

            {/* 04 쿠폰 & 마일리지 */}
            <section className="co-card">
              <header className="co-card-head">
                <h2>
                  <span className="co-no">04</span> 쿠폰 및 스노우 마일리지
                </h2>
                <em className="co-tag is-red">최대 혜택 자동 적용됨</em>
              </header>
              <div className="co-benefit">
                <div className="co-bn-top">
                  <span>
                    <Ticket size={14} /> 적용 가능 쿠폰 ({COUPONS.length - 1}개
                    보유)
                  </span>
                  <b className="is-red">
                    {couponOff > 0 ? `-${won(couponOff)}` : "-0원"}
                  </b>
                </div>
                <div className="co-bn-row">
                  <select
                    value={coupon}
                    onChange={(e) => setCoupon(e.target.value)}
                  >
                    {COUPONS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  {couponOff > 0 && <em className="co-applied">적용완료</em>}
                </div>
              </div>
              <div className="co-benefit">
                <div className="co-bn-top">
                  <span>❄ 스노우 마일리지</span>
                  <b>보유 {mileage.toLocaleString("ko-KR")}P</b>
                </div>
                <div className="co-bn-row">
                  <input
                    inputMode="numeric"
                    value={pointStr}
                    disabled={maxPoint === 0}
                    onChange={(e) =>
                      setPointStr(e.target.value.replace(/\D/g, "").slice(0, 9))
                    }
                    onBlur={() => setPointStr(usePoint ? String(usePoint) : "")}
                    placeholder="0"
                    aria-label="사용할 마일리지"
                  />
                  <button
                    type="button"
                    disabled={maxPoint === 0}
                    onClick={() => setPointStr(String(maxPoint))}
                  >
                    전액사용
                  </button>
                </div>
                <p className="co-note">
                  1,000P 이상 보유 시 10P 단위로 사용 가능합니다. (이번 주문
                  최대 {maxPoint.toLocaleString("ko-KR")}P)
                </p>
              </div>
            </section>

            {/* 05 결제수단 */}
            <section className="co-card">
              <header className="co-card-head">
                <h2>
                  <span className="co-no">05</span> 결제 수단 선택
                </h2>
                <em className="co-tag">
                  <Lock size={11} /> 256비트 SSL 보안 결제
                </em>
              </header>
              <p className="co-label">간편 결제 (원클릭 페이)</p>
              <div className="co-easy is-3" role="radiogroup">
                {EASY_PAYS.map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    role="radio"
                    aria-checked={method === p.key}
                    className={method === p.key ? "is-on" : ""}
                    onClick={() => setMethod(p.key)}
                  >
                    <b>{p.label}</b>
                    <small>{p.sub}</small>
                  </button>
                ))}
              </div>
              <div
                className="co-methods"
                role="radiogroup"
                style={{ gridTemplateColumns: "1fr" }}
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={method === "card"}
                  className={method === "card" ? "is-on" : ""}
                  onClick={() => setMethod("card")}
                >
                  <CreditCard size={18} />
                  <span>
                    <b>신용 / 체크카드</b>
                    <small>주요 카드사 최대 12개월 무이자</small>
                  </span>
                </button>
              </div>
              {method === "card" && realPay && (
                <p
                  style={{
                    margin: "12px 2px 0",
                    fontSize: 13,
                    color: "#6c685f",
                  }}
                >
                  결제하기를 누르면 토스페이먼츠 결제창이 열려요. 카드 정보는
                  결제창에서 입력해요.
                </p>
              )}
              {method === "card" && !realPay && (
                <div className="co-cardbox">
                  <label className="co-field">
                    카드번호
                    <input
                      inputMode="numeric"
                      value={card.no}
                      onChange={setCardField("no", fmtCard)}
                      placeholder="0000 0000 0000 0000"
                      autoComplete="cc-number"
                    />
                  </label>
                  <div className="co-row2">
                    <label className="co-field">
                      유효기간
                      <input
                        value={card.exp}
                        onChange={setCardField("exp", fmtExp)}
                        placeholder="MM/YY"
                        autoComplete="cc-exp"
                      />
                    </label>
                    <label className="co-field">
                      CVC
                      <input
                        inputMode="numeric"
                        maxLength={3}
                        value={card.cvc}
                        onChange={setCardField("cvc", (v) =>
                          v.replace(/\D/g, ""),
                        )}
                        placeholder="3자리"
                        autoComplete="cc-csc"
                      />
                    </label>
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* ───── 우측 사이드바 ───── */}
          <aside className="co-side">
            <section className="co-summary">
              <h2>최종 결제 금액 요약</h2>
              <dl>
                <div>
                  <dt>총 상품 금액</dt>
                  <dd>{won(subtotal)}</dd>
                </div>
                <div className="is-red">
                  <dt>홀리데이 시즌 할인</dt>
                  <dd>-{won(season)}</dd>
                </div>
                <div className="is-red">
                  <dt>크리스마스 쿠폰 할인</dt>
                  <dd>-{won(couponOff)}</dd>
                </div>
                {usePoint > 0 && (
                  <div className="is-red">
                    <dt>스노우 마일리지</dt>
                    <dd>-{won(usePoint)}</dd>
                  </div>
                )}
                <div>
                  <dt>선물 포장 &amp; 틴케이스</dt>
                  <dd>
                    {pack === "signature" ? (
                      <>
                        0원 <del>{won(SIGNATURE_PACK_ORIG)}</del>
                      </>
                    ) : (
                      "0원"
                    )}
                  </dd>
                </div>
                <div>
                  <dt>배송비</dt>
                  <dd>
                    {shipping === 0 ? "0원 (전 품목 무료배송)" : won(shipping)}
                  </dd>
                </div>
              </dl>
              <div className="co-final">
                <span>최종 결제 금액</span>
                <strong>
                  {finalPay.toLocaleString("ko-KR")}
                  <small>원</small>
                </strong>
              </div>
              <p className="co-earn">
                ❄ 결제 시 스노우 마일리지 {earn.toLocaleString("ko-KR")}P (1%)
                즉시 적립 예정
              </p>

              <div className="co-agree">
                <label className="co-check">
                  <input
                    type="checkbox"
                    checked={allAgree}
                    onChange={(e) =>
                      setAgree({
                        terms: e.target.checked,
                        privacy: e.target.checked,
                      })
                    }
                  />
                  <span className="co-box">
                    {allAgree && <Check size={12} />}
                  </span>{" "}
                  주문 내용 확인 및 결제/반품 약관에 모두 동의합니다.
                </label>
                <ul>
                  <li>
                    <label className="co-check is-sm">
                      <input
                        type="checkbox"
                        checked={agree.terms}
                        onChange={(e) =>
                          setAgree((p) => ({ ...p, terms: e.target.checked }))
                        }
                      />
                      <span className="co-box">
                        {agree.terms && <Check size={11} />}
                      </span>{" "}
                      홀리데이 시즌 주문 교환/반품 60일 보장
                    </label>
                    <details>
                      <summary>보기</summary>
                      <p>
                        수령 후 60일 이내 교환·반품이 가능해요. (맞춤 제작 상품
                        제외)
                      </p>
                    </details>
                  </li>
                  <li>
                    <label className="co-check is-sm">
                      <input
                        type="checkbox"
                        checked={agree.privacy}
                        onChange={(e) =>
                          setAgree((p) => ({ ...p, privacy: e.target.checked }))
                        }
                      />
                      <span className="co-box">
                        {agree.privacy && <Check size={11} />}
                      </span>{" "}
                      개인정보 제3자 제공 동의
                    </label>
                    <details>
                      <summary>보기</summary>
                      <p>배송을 위해 받는 분 정보가 택배사에 제공돼요.</p>
                    </details>
                  </li>
                </ul>
              </div>

              {!user && (
                <p className="co-login-note">
                  결제하려면 로그인이 필요해요. 버튼을 누르면 로그인 창이
                  열려요.
                </p>
              )}
              {err && (
                <p className="co-err" role="alert">
                  {err}
                </p>
              )}

              {realPay && payApi.TEST_MODE && (
                <p
                  style={{
                    margin: "0 0 10px",
                    padding: "8px 12px",
                    borderRadius: 8,
                    background: "#fff7e0",
                    color: "#8a6314",
                    fontSize: 12,
                    textAlign: "center",
                  }}
                >
                  테스트 결제 모드예요 · 실제로 결제되지 않아요
                </p>
              )}
              <button type="submit" className="co-pay" disabled={busy}>
                {!user ? (
                  "로그인하고 결제하기"
                ) : busy ? (
                  "결제 처리 중…"
                ) : (
                  <>
                    {won(finalPay)} 결제하고 크리스마스 선물 받기{" "}
                    <Gift size={16} />
                  </>
                )}
              </button>
              <p className="co-ship-badge">
                <Truck size={14} /> 12월 23일(수) 안전 포장 보장 (크리스마스
                이브 전 도착)
              </p>
              <div className="co-trust">
                <span>
                  <ShieldCheck size={13} /> TLS 1.3 암호화 보호
                </span>
                <span>
                  <RotateCcw size={13} /> 7일 이내 안심 반품
                </span>
              </div>
            </section>

            <section className="co-mini">
              <h3>
                <Gift size={14} /> 홀리데이 전용 구매 혜택 <em>VIP 특전</em>
              </h3>
              <ul className="co-perks">
                <li>
                  <b>
                    <Check size={13} /> 스페셜 기프트 카드 팩 무료 증정
                  </b>
                  <small>
                    골드박 엠보싱 캘리그라피 카드 세트 (선착순 300명)
                  </small>
                </li>
                <li>
                  <b>
                    <Clock size={13} /> 12/24 도착 보장 마감 카운트다운
                  </b>
                  <small>오늘 18:00 결제 시 100% 이브 전 도착 확정</small>
                </li>
                <li>
                  <b>
                    <Leaf size={13} /> 따뜻한 겨울 숲 조성 1% 기부
                  </b>
                  <small>결제액의 일부가 트리 심기 캠페인에 기부됩니다.</small>
                </li>
              </ul>
            </section>

            <section className="co-mini co-pack-card">
              <Package size={18} />
              <p>
                <b>시그니처 레드 벨벳 패키지</b>
                <small>틴케이스 + 친환경 앤틱 솔방울 리본 무료 포장</small>
              </p>
              <em>포장 포함</em>
            </section>

            <section className="co-mini co-review">
              <p className="co-rate">
                <span>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} size={13} fill="currentColor" />
                  ))}
                </span>{" "}
                4.9 / 5.0 <small>후기 1,842건</small>
              </p>
              <blockquote>
                “포장이 너무 고급스러워서 크리스마스 선물용으로 감동 그
                자체였어요! 따뜻하고 묵직한 촉감이 최고입니다.”
              </blockquote>
              <small>구매자 이*운 님 (홀리데이 파자마) · 실제 구매 인증</small>
            </section>

            <section className="co-mini co-help">
              <p>
                <b>24시간 크리스마스 긴급 배송 컨시어지</b>
                <small>
                  배송 일정 및 대량 선물 포장 상담은 전문 어드바이저가
                  실시간으로 안내해 드립니다.
                </small>
              </p>
              <div>
                <a href="tel:1800-6424527">
                  <Phone size={13} /> 1800-NICHOLAS
                </a>
                <button type="button" onClick={onMyPage}>
                  <MessageCircle size={13} /> 실시간 상담
                </button>
              </div>
            </section>
          </aside>
        </form>
      </div>

      {sheet && (
        <MockPay
          provider={method}
          amount={finalPay}
          orderName={
            lines.length > 1
              ? `${lines[0].name} 외 ${lines.length - 1}건`
              : lines[0]?.name || ""
          }
          onCancel={() => {
            setSheet(false);
            setErr(
              `${easyName(method) || "간편결제"} 결제를 취소했어요. 다시 시도해주세요.`,
            );
          }}
          onSuccess={finishOrder}
        />
      )}
    </div>
  );
}
