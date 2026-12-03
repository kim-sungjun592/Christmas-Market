import { Fragment, useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronRight,
  CreditCard,
  Crown,
  Eye,
  Heart,
  Home,
  KeyRound,
  Landmark,
  LogOut,
  MapPin,
  MessageCircle,
  MessageSquare,
  Package,
  Pause,
  Phone,
  Play,
  Plane,
  Plus,
  Repeat,
  RotateCcw,
  ShoppingCart,
  Snowflake,
  Star,
  Ticket,
  Trash2,
  Truck,
  User,
  UserCog,
  Gift,
} from "lucide-react";
import "./MyPage.css";
import * as authApi from "./api/auth";
import { saveUserData } from "./api/userData";

/* ───────── 공통 유틸 ───────── */
const STEP_MS = 12000; // 데모: 12초마다 배송 단계 1칸 진행 (실제 서비스면 서버 값으로 교체)
const STEPS = [
  "주문 접수",
  "선물 포장",
  "썰매 상자 적재",
  "특급 배송 중",
  "문 앞 도착",
];
const won = (n) => (Number(n) || 0).toLocaleString("ko-KR") + "원";
const load = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? d;
  } catch {
    return d;
  }
};
// 저장 → localStorage + 서버(계정별 DB)
const save = (k, v) => saveUserData(k, v);
const pad = (n) => String(n).padStart(2, "0");
const fmtDate = (ms) => {
  if (!ms) return "-";
  const d = new Date(ms);
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;
};
const fmtTime = (ms) => {
  const d = new Date(ms);
  return `${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

/* cm_orders → 화면용 주문 (두 결제 경로의 데이터 모양 차이를 여기서 맞춤) */
const getOrders = () =>
  load("cm_orders", [])
    .filter(Boolean)
    .map((o) => ({
      ...o,
      at: o.at ?? 0, // at 없는 예전 주문은 배송완료로 취급
      itemName: o.itemName || o.name || "크리스마스 마켓 상품",
      qty: o.qty || 1,
    }));

const stageOf = (o, now) =>
  o.canceled ? -1 : o.at ? Math.min(4, Math.floor((now - o.at) / STEP_MS)) : 4;

const statusOf = (o, now) => {
  if (o.canceled) return { key: "cancel", label: "취소완료" };
  if (o.returned) return { key: "cancel", label: "반품접수" };
  const s = stageOf(o, now);
  if (s <= 1)
    return { key: "paid", label: s === 0 ? "결제완료" : "상품준비중" };
  if (s < 4) return { key: "ship", label: "배송중" };
  return { key: "done", label: "배송완료" };
};

const MENU = [
  {
    title: "나의 쇼핑 정보",
    items: [
      ["orders", "주문 / 배송 조회", Package],
      ["cancel", "취소 / 반품 / 교환 내역", RotateCcw],
      ["subs", "정기배송 관리", Repeat],
    ],
  },
  {
    title: "나의 혜택 & 자산",
    items: [
      ["mileage", "스노우 마일리지 내역", Snowflake],
      ["coupons", "쿠폰함", Ticket],
      ["gift", "홀리데이 기프트 카드", CreditCard],
    ],
  },
  {
    title: "나의 활동",
    items: [
      ["wish", "찜한 상품 (위시리스트)", Heart],
      ["recent", "최근 본 상품", Eye],
      ["reviews", "작성한 상품 후기", Star],
      ["inquiry", "1:1 홀리데이 문의 내역", MessageSquare],
    ],
  },
  {
    title: "회원 정보 관리",
    items: [
      ["address", "배송지 관리", MapPin],
      ["profile", "회원정보 수정", UserCog],
      ["refund", "환불 계좌 관리", Landmark],
      ["password", "비밀번호 변경", KeyRound],
    ],
  },
];

const TAB_TITLES = Object.fromEntries(
  MENU.flatMap((g) => g.items.map(([k, l]) => [k, l])),
);

const DEFAULT_COUPONS = [
  {
    id: "c1",
    name: "크리스마스 15% 웰컴 쿠폰",
    desc: "최대 30,000원 할인",
    exp: "2026.12.31",
    used: false,
  },
  {
    id: "c2",
    name: "시크릿 산타 5,000원 쿠폰",
    desc: "3만원 이상 구매 시",
    exp: "2026.12.31",
    used: false,
  },
  {
    id: "c3",
    name: "무료배송 쿠폰",
    desc: "배송비 3,000원 할인",
    exp: "2027.01.15",
    used: false,
  },
  {
    id: "c4",
    name: "선물포장 무료 쿠폰",
    desc: "리본 포장 + 메시지 카드",
    exp: "2027.01.15",
    used: false,
  },
];
const COUPON_CODES = {
  SNOW2026: {
    name: "스노우 10% 할인 쿠폰",
    desc: "최대 20,000원 할인",
    exp: "2027.01.31",
  },
  MERRY1225: {
    name: "메리 크리스마스 7,000원 쿠폰",
    desc: "5만원 이상 구매 시",
    exp: "2026.12.25",
  },
};

const GRADES = [
  { min: 300000, name: "Festive Gold", desc: "VIP 전용 15% 쿠폰 상시 혜택" },
  { min: 100000, name: "Festive Silver", desc: "5% 추가 적립 혜택" },
  { min: 0, name: "Winter Green", desc: "구매하고 등급을 올려보세요" },
];

/* ───────── 컴포넌트 ───────── */
export default function MyPage({
  user,
  wish = [],
  cartCount = 0,
  onUpdateUser,
  onLogout,
  onOpenView,
  onAddCart,
  onToggleWish,
  onBuy,
  onClose,
}) {
  const [tab, setTab] = useState("home");
  const [now, setNow] = useState(Date.now());
  const [orders, setOrders] = useState(getOrders);
  const [filter, setFilter] = useState("all");
  const [openNo, setOpenNo] = useState(null); // 주문 상세 펼침
  const [msg, setMsg] = useState("");
  const msgTimer = useRef(null);

  const [addresses, setAddresses] = useState(() =>
    load("cm_addresses", [
      {
        id: 1,
        label: "우리집",
        receiver: user?.name || "",
        phone: "",
        addr: "서울특별시 강남구 테헤란로 123, 4층",
        isDefault: true,
      },
    ]),
  );
  const [coupons, setCoupons] = useState(() =>
    load("cm_coupons", DEFAULT_COUPONS),
  );
  const [gift, setGift] = useState(() => load("cm_gift", { balance: 0 }));
  const [subs, setSubs] = useState(() => load("cm_subs", []));
  const [reviews, setReviews] = useState(() => load("cm_reviews", []));
  const [inqs, setInqs] = useState(() => load("cm_inq", []));
  const [refund, setRefund] = useState(() => load("cm_refund", null));
  const [recent, setRecent] = useState(() => load("cm_recent", []));

  // 폼 상태
  const [addrForm, setAddrForm] = useState(null);
  const [couponCode, setCouponCode] = useState("");
  const [subForm, setSubForm] = useState({ idx: 0, cycle: "2주" });
  const [revForm, setRevForm] = useState({ no: "", rating: 5, text: "" });
  const [inqForm, setInqForm] = useState({ title: "", body: "" });
  const [refundForm, setRefundForm] = useState(
    refund || { bank: "국민은행", no: "", holder: user?.name || "" },
  );
  const [profileForm, setProfileForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
  });
  const [pw, setPw] = useState({ cur: "", next: "", cfm: "" });
  const [showDetail, setShowDetail] = useState(false);

  const flash = (m) => {
    setMsg(m);
    clearTimeout(msgTimer.current);
    msgTimer.current = setTimeout(() => setMsg(""), 2200);
  };
  useEffect(() => () => clearTimeout(msgTimer.current), []);

  // 1초마다: 현재 시각 갱신 + 결제로 새로 생긴 주문 반영 → 실시간 배송 현황이 계속 움직임
  useEffect(() => {
    const t = setInterval(() => {
      setNow(Date.now());
      const next = getOrders();
      setOrders((p) => (JSON.stringify(p) === JSON.stringify(next) ? p : next));
      setRecent(load("cm_recent", []));
    }, 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab]);

  const saveOrders = (next) => {
    setOrders(next);
    save("cm_orders", next);
  };

  if (!user) {
    return (
      <div className="mp-backdrop">
        <main className="mp-page">
          <div className="mp-login-req">
            <p>로그인이 필요한 페이지예요.</p>
            <button type="button" className="mp-btn is-dark" onClick={onClose}>
              홈으로 돌아가기
            </button>
          </div>
        </main>
      </div>
    );
  }

  /* ───── 파생 데이터 ───── */
  const valid = orders.filter((o) => !o.canceled);
  const reversed = [...orders].reverse();
  const activeOrder =
    [...valid].reverse().find((o) => stageOf(o, now) < 4 && !o.returned) ||
    null;
  const shippingCount = valid.filter(
    (o) => statusOf(o, now).key === "ship",
  ).length;
  const totalSpent = valid.reduce((s, o) => s + (Number(o.total) || 0), 0);
  const grade = GRADES.find((g) => totalSpent >= g.min);
  const defaultAddr = addresses.find((a) => a.isDefault) || addresses[0];

  // 마일리지: 가입 5,000P + 결제금액 1% 적립 + 후기 500P
  const ledger = [
    ...valid.map((o) => ({
      at: o.at,
      desc: `구매 적립 (${o.no})`,
      amt: Math.floor((Number(o.total) || 0) * 0.01),
    })),
    ...reviews.map((r) => ({
      at: r.at,
      desc: `후기 작성 (${r.name})`,
      amt: 500,
    })),
  ]
    .filter((r) => r.amt > 0)
    .sort((a, b) => b.at - a.at);
  ledger.push({ at: 0, desc: "회원 가입 축하 적립", amt: 5000 });
  const mileage = ledger.reduce((s, r) => s + r.amt, 0);

  const couponLeft = coupons.filter((c) => !c.used).length;
  const reviewable = orders.filter(
    (o) =>
      stageOf(o, now) === 4 &&
      !o.canceled &&
      !o.returned &&
      !reviews.some((r) => r.no === o.no),
  );

  const meta = {
    orders: shippingCount
      ? `${shippingCount} 배송중`
      : orders.length
        ? `${orders.length}건`
        : "0건",
    cancel: `${orders.filter((o) => o.canceled || o.returned).length}건`,
    subs: subs.length
      ? `${subs.filter((s) => s.active).length}건 진행`
      : "등록 없음",
    mileage: `${mileage.toLocaleString("ko-KR")} P`,
    coupons: `${couponLeft} 장`,
    gift: `잔액 ${won(gift.balance)}`,
    wish: `${wish.length}`,
    recent: `${recent.length}`,
    reviews: `${reviews.length}건 작성완료`,
    inquiry: `${inqs.length}건`,
    address: (defaultAddr?.addr || "").slice(0, 8) + (defaultAddr ? "…" : ""),
    refund: refund ? "등록완료" : "미등록",
  };

  /* ───── 액션 ───── */
  const cancelOrder = (o) => {
    if (!window.confirm("주문을 취소할까요?")) return;
    saveOrders(
      orders.map((x) =>
        x.no === o.no ? { ...x, canceled: true, canceledAt: Date.now() } : x,
      ),
    );
    flash("주문이 취소되었어요.");
  };
  const returnOrder = (o) => {
    if (!window.confirm("반품 / 교환을 신청할까요?")) return;
    saveOrders(
      orders.map((x) =>
        x.no === o.no ? { ...x, returned: true, returnedAt: Date.now() } : x,
      ),
    );
    flash("반품 / 교환 신청이 접수되었어요.");
  };
  const skipStep = (o) =>
    saveOrders(
      orders.map((x) => (x.no === o.no ? { ...x, at: x.at - STEP_MS } : x)),
    );
  const goReview = (o) => {
    setRevForm({ no: o.no, rating: 5, text: "" });
    setTab("reviews");
  };

  const persistAddr = (next) => {
    setAddresses(next);
    save("cm_addresses", next);
  };
  const submitAddr = (e) => {
    e.preventDefault();
    const f = addrForm;
    if (!f.label.trim() || !f.addr.trim()) return;
    if (f.id) {
      persistAddr(addresses.map((a) => (a.id === f.id ? { ...a, ...f } : a)));
    } else {
      persistAddr([
        ...addresses,
        { ...f, id: Date.now(), isDefault: addresses.length === 0 },
      ]);
    }
    setAddrForm(null);
    flash("배송지가 저장되었어요.");
  };

  const registerCoupon = (e) => {
    e.preventDefault();
    const code = couponCode.trim().toUpperCase();
    const c = COUPON_CODES[code];
    if (!c) return flash("유효하지 않은 쿠폰 번호예요.");
    if (coupons.some((x) => x.id === code))
      return flash("이미 등록한 쿠폰이에요.");
    const next = [{ id: code, ...c, used: false }, ...coupons];
    setCoupons(next);
    save("cm_coupons", next);
    setCouponCode("");
    flash("쿠폰이 등록되었어요.");
  };
  const useCoupon = (id) => {
    const next = coupons.map((c) => (c.id === id ? { ...c, used: true } : c));
    setCoupons(next);
    save("cm_coupons", next);
    flash("쿠폰을 사용 처리했어요. (데모)");
  };

  const chargeGift = (amt) => {
    const next = { balance: gift.balance + amt };
    setGift(next);
    save("cm_gift", next);
    flash(`${won(amt)} 충전되었어요.`);
  };

  const subCandidates = (() => {
    const m = new Map();
    orders.forEach((o) =>
      m.set(o.itemName, {
        name: o.itemName,
        img: o.img,
        price: o.unit || Math.round((Number(o.total) || 0) / o.qty),
      }),
    );
    wish.forEach((w) =>
      m.set(w.name, { name: w.name, img: w.img, price: w.price }),
    );
    return [...m.values()];
  })();
  const addSub = (e) => {
    e.preventDefault();
    const it = subCandidates[subForm.idx];
    if (!it) return flash("주문하거나 찜한 상품이 있어야 신청할 수 있어요.");
    const days = subForm.cycle === "2주" ? 14 : 28;
    const next = [
      ...subs,
      {
        id: Date.now(),
        ...it,
        cycle: subForm.cycle,
        active: true,
        next: Date.now() + days * 86400000,
      },
    ];
    setSubs(next);
    save("cm_subs", next);
    flash("정기배송이 신청되었어요.");
  };
  const patchSubs = (next) => {
    setSubs(next);
    save("cm_subs", next);
  };

  const submitReview = (e) => {
    e.preventDefault();
    const o = orders.find((x) => x.no === revForm.no);
    if (!o) return flash("후기를 작성할 주문을 선택해주세요.");
    if (revForm.text.trim().length < 5)
      return flash("후기를 5자 이상 작성해주세요.");
    const next = [
      {
        no: o.no,
        name: o.itemName,
        img: o.img,
        rating: revForm.rating,
        text: revForm.text.trim(),
        at: Date.now(),
      },
      ...reviews,
    ];
    setReviews(next);
    save("cm_reviews", next);
    setRevForm({ no: "", rating: 5, text: "" });
    flash("후기가 등록되었어요. +500P 적립!");
  };
  const delReview = (no) => {
    const next = reviews.filter((r) => r.no !== no);
    setReviews(next);
    save("cm_reviews", next);
  };

  const submitInq = (e) => {
    e.preventDefault();
    if (!inqForm.title.trim() || !inqForm.body.trim()) return;
    const next = [{ id: Date.now(), ...inqForm, at: Date.now() }, ...inqs];
    setInqs(next);
    save("cm_inq", next);
    setInqForm({ title: "", body: "" });
    flash("문의가 접수되었어요.");
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    const name = profileForm.name.trim();
    if (!name) return flash("이름을 입력해주세요.");
    try {
      const u = await authApi.updateProfile({
        name,
        phone: profileForm.phone,
      });
      onUpdateUser?.({ ...user, ...u });
      flash("회원 정보가 저장되었어요.");
    } catch (err) {
      flash(err.message || "저장에 실패했어요.");
    }
  };
  const saveRefund = (e) => {
    e.preventDefault();
    if (!/^\d{8,16}$/.test(refundForm.no.replace(/-/g, "")))
      return flash("계좌번호는 숫자 8~16자리로 입력해주세요.");
    if (!refundForm.holder.trim()) return flash("예금주를 입력해주세요.");
    setRefund(refundForm);
    save("cm_refund", refundForm);
    flash("환불 계좌가 등록되었어요.");
  };
  const savePw = async (e) => {
    e.preventDefault();
    if (!pw.cur) return flash("현재 비밀번호를 입력해주세요.");
    if (pw.next.length < 6) return flash("새 비밀번호는 6자 이상이어야 해요.");
    if (pw.next !== pw.cfm) return flash("새 비밀번호가 서로 달라요.");
    try {
      await authApi.changePassword({ current: pw.cur, next: pw.next });
      setPw({ cur: "", next: "", cfm: "" });
      flash("비밀번호가 변경되었어요.");
    } catch (err) {
      flash(err.message || "비밀번호 변경에 실패했어요.");
    }
  };

  /* ───── 렌더 조각 ───── */
  const Head = ({ title, sub, right }) => (
    <div className="mp-sec-head">
      <div>
        <h2>{title}</h2>
        {sub && <p>{sub}</p>}
      </div>
      {right}
    </div>
  );

  const Empty = ({ children }) => <div className="mp-empty">{children}</div>;

  const renderDelivery = () => {
    const o = activeOrder;
    if (!o) {
      return (
        <section className="mp-card mp-ship">
          <div className="mp-ship-top">
            <div className="mp-ship-title">
              <span className="mp-ship-ico">
                <Plane size={20} />
              </span>
              <h2>실시간 산타 &amp; 루돌프 특급 배송 현황</h2>
            </div>
          </div>
          <div className="mp-ship-idle">
            <Plane size={26} />
            <p>진행 중인 배송이 없어요.</p>
            <small>
              상품을 결제하면 산타 썰매가 출발하는 모습이 이곳에 실시간으로
              표시돼요.
            </small>
          </div>
        </section>
      );
    }
    const s = stageOf(o, now);
    const elapsed = now - o.at;
    const pct = Math.min(100, Math.round((elapsed / (STEP_MS * 4)) * 100));
    const remain = Math.max(0, Math.ceil((o.at + STEP_MS * 4 - now) / 1000));
    const addr = o.addr || defaultAddr?.addr || "-";
    return (
      <section className="mp-card mp-ship">
        <div className="mp-ship-top">
          <div className="mp-ship-title">
            <span className="mp-ship-ico">
              <Plane size={20} />
            </span>
            <div>
              <h2>
                <i className="mp-live" /> 실시간 산타 &amp; 루돌프 특급 배송
                현황
              </h2>
              <p>
                주문번호 <b>{o.no}</b> | {fmtDate(o.at)} 주문 · 도착까지 약{" "}
                {remain}초 (데모 속도)
              </p>
            </div>
          </div>
          <span className="mp-norad">NORAD 연동 추적 중</span>
        </div>

        <div className="mp-map">
          <div className="mp-map-top">
            <span className="mp-chip">
              현재 단계: {s + 1}단계 ({STEPS[s]}) 진행률 {pct}%
            </span>
            <span className="mp-map-loc">
              <Truck size={13} /> 현재 위치:{" "}
              {s < 2
                ? "산타 마을 작업실"
                : s < 4
                  ? "서울 강남구 배송 캠프 이동 중"
                  : "문 앞"}
            </span>
          </div>
          <div className="mp-route">
            <div className="mp-route-fill" style={{ width: `${pct}%` }} />
            <span className="mp-sleigh" style={{ left: `${pct}%` }}>
              🦌🛷
            </span>
          </div>
          <ol className="mp-steps">
            {STEPS.map((label, i) => (
              <li
                key={label}
                className={
                  i < s || s === 4 ? "is-done" : i === s ? "is-now" : ""
                }
              >
                <span className="mp-dot">
                  {i < s || s === 4 ? (
                    <Check size={13} />
                  ) : i === 3 ? (
                    <Truck size={13} />
                  ) : (
                    i + 1
                  )}
                </span>
                <b>{`0${i + 1} ${label}`}</b>
                <small>
                  {i <= s ? fmtTime(o.at + i * STEP_MS).slice(0, 11) : "예정"}
                </small>
              </li>
            ))}
          </ol>
          <div className="mp-map-bottom">
            <span>
              배송 기사님(산타 메신저): <b>루돌프 3호 익스프레스</b>
            </span>
            <div className="mp-map-btns">
              {s < 4 && (
                <button
                  type="button"
                  className="mp-btn is-red"
                  onClick={() => skipStep(o)}
                >
                  다음 단계로 (데모) <ArrowRight size={13} />
                </button>
              )}
              <button
                type="button"
                className="mp-btn is-light"
                onClick={() => setShowDetail((v) => !v)}
              >
                배송조회 상세
              </button>
            </div>
          </div>
        </div>

        {showDetail && (
          <ul className="mp-detail">
            {STEPS.map((l, i) => (
              <li key={l} className={i <= s ? "is-on" : ""}>
                <span>{l}</span>
                <em>{i <= s ? fmtTime(o.at + i * STEP_MS) : "-"}</em>
              </li>
            ))}
          </ul>
        )}

        <div className="mp-ship-addr">
          <span>
            <MapPin size={13} /> 배송지: [기본] {addr}
          </span>
          <em>문 앞 (부재 시 경비실 보관)</em>
        </div>
      </section>
    );
  };

  const FILTERS = [
    ["all", "전체", orders.length],
    [
      "paid",
      "입금/결제",
      orders.filter((o) => statusOf(o, now).key === "paid").length,
    ],
    [
      "ship",
      "배송중",
      orders.filter((o) => statusOf(o, now).key === "ship").length,
    ],
    [
      "done",
      "배송완료",
      orders.filter((o) => statusOf(o, now).key === "done").length,
    ],
    [
      "cancel",
      "취소/교환",
      orders.filter((o) => statusOf(o, now).key === "cancel").length,
    ],
  ];

  const renderOrders = (limit) => {
    let list = reversed.filter(
      (o) => filter === "all" || statusOf(o, now).key === filter,
    );
    if (limit) list = list.slice(0, limit);
    return (
      <section className="mp-card">
        <Head
          title="최근 주문 / 배송 내역"
          sub="최근 3개월간 주문하신 홀리데이 선물 목록입니다."
          right={
            limit && orders.length > limit ? (
              <button
                type="button"
                className="mp-more"
                onClick={() => setTab("orders")}
              >
                전체보기 <ChevronRight size={14} />
              </button>
            ) : null
          }
        />
        <div className="mp-filters">
          {FILTERS.map(([k, l, n]) => (
            <button
              key={k}
              type="button"
              className={filter === k ? "is-on" : ""}
              onClick={() => setFilter(k)}
            >
              {l} ({n})
            </button>
          ))}
        </div>

        {list.length === 0 ? (
          <Empty>해당하는 주문 내역이 없습니다.</Empty>
        ) : (
          list.map((o) => {
            const st = statusOf(o, now);
            const s = stageOf(o, now);
            return (
              <article className="mp-order" key={o.no}>
                <div className="mp-order-head">
                  <span>
                    <b>{fmtDate(o.at)} 주문</b> | 주문번호: {o.no}
                  </span>
                  <span>
                    <i className={`mp-pill is-${st.key}`}>{st.label}</i>
                    <button
                      type="button"
                      className="mp-link"
                      onClick={() => setOpenNo(openNo === o.no ? null : o.no)}
                    >
                      주문상세 보기
                    </button>
                  </span>
                </div>
                <div className="mp-order-body">
                  {o.img ? (
                    <img src={o.img} alt={o.itemName} />
                  ) : (
                    <span className="mp-thumb-ph">
                      <Gift size={22} />
                    </span>
                  )}
                  <div className="mp-order-info">
                    <h3>{o.itemName}</h3>
                    <p>
                      수량: {o.qty}개{o.wrap ? " · 선물포장" : ""}
                    </p>
                    <strong>{won(o.total)}</strong>
                  </div>
                  <div className="mp-order-side">
                    {o.canceled
                      ? "주문이 취소되었어요"
                      : o.returned
                        ? "반품 / 교환 처리 중"
                        : s < 4
                          ? "특급배송 진행 중"
                          : "배송이 완료되었어요"}
                  </div>
                </div>
                {openNo === o.no && (
                  <ul className="mp-order-detail">
                    <li>
                      <span>받는 분</span>
                      <b>{o.recv || user.name}</b>
                    </li>
                    <li>
                      <span>배송지</span>
                      <b>{o.addr || defaultAddr?.addr || "-"}</b>
                    </li>
                    <li>
                      <span>결제수단</span>
                      <b>
                        {{
                          card: "신용·체크카드",
                          easy: "간편결제",
                          bank: "무통장입금",
                        }[o.method] || "카드"}
                      </b>
                    </li>
                    <li>
                      <span>적립 예정</span>
                      <b>
                        {Math.floor(
                          (Number(o.total) || 0) * 0.01,
                        ).toLocaleString("ko-KR")}{" "}
                        P
                      </b>
                    </li>
                  </ul>
                )}
                <div className="mp-order-foot">
                  <span>
                    총 결제금액: <b>{won(o.total)}</b>
                  </span>
                  <div className="mp-order-btns">
                    {!o.canceled && !o.returned && s < 4 && (
                      <button
                        type="button"
                        className="mp-btn is-dark"
                        onClick={() => setTab("orders")}
                      >
                        <Truck size={13} /> 실시간 배송조회
                      </button>
                    )}
                    {!o.canceled && !o.returned && s <= 1 && (
                      <button
                        type="button"
                        className="mp-btn is-light"
                        onClick={() => cancelOrder(o)}
                      >
                        주문취소
                      </button>
                    )}
                    {s === 4 && !o.canceled && !o.returned && (
                      <>
                        {!reviews.some((r) => r.no === o.no) && (
                          <button
                            type="button"
                            className="mp-btn is-red"
                            onClick={() => goReview(o)}
                          >
                            리뷰 작성하기 (+500P)
                          </button>
                        )}
                        {o.pid && (
                          <button
                            type="button"
                            className="mp-btn is-light"
                            onClick={() =>
                              onBuy?.(o.pid, {
                                name: o.itemName,
                                price: o.unit,
                                img: o.img,
                              })
                            }
                          >
                            재구매
                          </button>
                        )}
                        <button
                          type="button"
                          className="mp-btn is-light"
                          onClick={() => returnOrder(o)}
                        >
                          반품/교환 신청
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })
        )}
      </section>
    );
  };

  const renderBenefits = () => (
    <section className="mp-block">
      <Head
        title="보유 혜택 & 쿠폰"
        sub="따뜻한 쇼핑을 위한 마일리지와 시크릿 쿠폰팩을 확인하세요."
      />
      <div className="mp-benefits">
        <div className="mp-ben">
          <span className="mp-ben-ico is-green">
            <Snowflake size={18} />
          </span>
          <small>스노우 마일리지</small>
          <strong>
            {mileage.toLocaleString("ko-KR")} <i>P</i>
          </strong>
          <p>구매 금액의 1%가 자동 적립돼요</p>
          <button type="button" onClick={() => setTab("mileage")}>
            내역보기 <ChevronRight size={13} />
          </button>
        </div>
        <div className="mp-ben">
          <span className="mp-ben-ico is-red">
            <Ticket size={18} />
          </span>
          <small>홀리데이 할인 쿠폰</small>
          <strong>
            {couponLeft} <i>장</i>
          </strong>
          <p>
            {coupons.find((c) => !c.used)?.name || "사용 가능한 쿠폰이 없어요"}
          </p>
          <button type="button" onClick={() => setTab("coupons")}>
            쿠폰 등록하기 <ChevronRight size={13} />
          </button>
        </div>
        <div className="mp-ben">
          <span className="mp-ben-ico is-gold">
            <CreditCard size={18} />
          </span>
          <small>홀리데이 기프트 카드</small>
          <strong>
            {gift.balance.toLocaleString("ko-KR")} <i>원</i>
          </strong>
          <p>선물용 카드를 충전해 보세요</p>
          <button type="button" onClick={() => setTab("gift")}>
            충전하기 <ChevronRight size={13} />
          </button>
        </div>
      </div>
    </section>
  );

  const productCard = ({ item, wishMode }) => (
    <article className="mp-pcard">
      <div className="mp-pimg">
        <img
          src={item.img}
          alt={item.name}
          onClick={() => onBuy?.(item.id, item)}
        />
        <button
          type="button"
          className={
            "mp-heart" +
            (wishMode || wish.some((w) => w.id === item.id) ? " is-on" : "")
          }
          onClick={() => onToggleWish?.(item.id, item)}
          aria-label="찜 토글"
        >
          <Heart
            size={15}
            fill={
              wishMode || wish.some((w) => w.id === item.id)
                ? "currentColor"
                : "none"
            }
          />
        </button>
      </div>
      <h3>{item.name}</h3>
      <strong>{won(item.price)}</strong>
      <button
        type="button"
        className="mp-cartbtn"
        onClick={() =>
          onAddCart?.(item.id, {
            name: item.name,
            price: item.price,
            img: item.img,
          })
        }
      >
        <ShoppingCart size={14} /> 장바구니 담기
      </button>
    </article>
  );

  const renderWish = (limit) => {
    const list = limit ? wish.slice(0, limit) : wish;
    return (
      <section className="mp-block">
        <Head
          title={
            <>
              내가 찜한 홀리데이 위시리스트{" "}
              <em className="mp-count">({wish.length})</em>
            </>
          }
          sub="마음에 담아둔 따뜻한 겨울 아이템들을 놓치지 마세요."
          right={
            limit && wish.length > limit ? (
              <button
                type="button"
                className="mp-more"
                onClick={() => setTab("wish")}
              >
                위시리스트 전체보기 <ChevronRight size={14} />
              </button>
            ) : null
          }
        />
        {list.length === 0 ? (
          <Empty>
            찜한 상품이 없어요. 마음에 드는 상품의 하트를 눌러 담아보세요.
          </Empty>
        ) : (
          <div className="mp-pgrid">
            {list.map((w) => (
              <Fragment key={w.id}>
                {productCard({ item: w, wishMode: true })}
              </Fragment>
            ))}
          </div>
        )}
      </section>
    );
  };

  const renderConcierge = () => (
    <section className="mp-concierge">
      <span className="mp-con-ico">
        <Crown size={22} />
      </span>
      <div>
        <small>HEARTHSIDE CONCIERGE SERVICE</small>
        <h3>24시간 홀리데이 컨시어지 고객센터</h3>
        <p>
          배송 문의, 선물 포장 옵션 변경, 사이즈 상담까지 산타 도우미가 즉시
          도와드립니다.
        </p>
      </div>
      <div className="mp-con-btns">
        <a className="mp-btn is-dark" href="tel:1800-6424527">
          <Phone size={14} /> 1800-NICHOLAS (연중무휴)
        </a>
        <button
          type="button"
          className="mp-btn is-light"
          onClick={() => setTab("inquiry")}
        >
          <MessageCircle size={14} /> 실시간 1:1 상담
        </button>
      </div>
    </section>
  );

  /* ───── 탭별 본문 ───── */
  const renderTab = () => {
    switch (tab) {
      case "home":
        return (
          <>
            {renderDelivery()}
            {renderOrders(3)}
            {renderBenefits()}
            {renderWish(3)}
            {renderConcierge()}
          </>
        );
      case "orders":
        return (
          <>
            {renderDelivery()}
            {renderOrders()}
          </>
        );
      case "cancel": {
        const list = reversed.filter((o) => o.canceled || o.returned);
        return (
          <section className="mp-card">
            <Head
              title="취소 / 반품 / 교환 내역"
              sub="취소하거나 반품·교환을 신청한 주문이에요."
            />
            {list.length === 0 ? (
              <Empty>취소 / 반품 / 교환 내역이 없어요.</Empty>
            ) : (
              <ul className="mp-rows">
                {list.map((o) => (
                  <li key={o.no}>
                    {o.img ? (
                      <img src={o.img} alt="" />
                    ) : (
                      <span className="mp-thumb-ph">
                        <Gift size={20} />
                      </span>
                    )}
                    <div>
                      <b>{o.itemName}</b>
                      <small>
                        {o.no} · {won(o.total)}
                      </small>
                    </div>
                    <div className="mp-row-right">
                      <i className="mp-pill is-cancel">
                        {o.canceled ? "취소완료" : "반품/교환 접수"}
                      </i>
                      <small>{fmtDate(o.canceledAt || o.returnedAt)}</small>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      }
      case "subs":
        return (
          <section className="mp-card">
            <Head
              title="정기배송 관리"
              sub="자주 사는 상품을 주기에 맞춰 받아보세요. (윈터 에디션)"
            />
            <form className="mp-inline-form" onSubmit={addSub}>
              <select
                value={subForm.idx}
                onChange={(e) =>
                  setSubForm({ ...subForm, idx: Number(e.target.value) })
                }
              >
                {subCandidates.length === 0 && (
                  <option>주문/찜한 상품이 없어요</option>
                )}
                {subCandidates.map((c, i) => (
                  <option key={c.name} value={i}>
                    {c.name}
                  </option>
                ))}
              </select>
              <select
                value={subForm.cycle}
                onChange={(e) =>
                  setSubForm({ ...subForm, cycle: e.target.value })
                }
              >
                <option>2주</option>
                <option>4주</option>
              </select>
              <button className="mp-btn is-dark">
                <Plus size={14} /> 정기배송 신청
              </button>
            </form>
            {subs.length === 0 ? (
              <Empty>신청한 정기배송이 없어요.</Empty>
            ) : (
              <ul className="mp-rows">
                {subs.map((s) => (
                  <li key={s.id}>
                    {s.img ? (
                      <img src={s.img} alt="" />
                    ) : (
                      <span className="mp-thumb-ph">
                        <Gift size={20} />
                      </span>
                    )}
                    <div>
                      <b>{s.name}</b>
                      <small>
                        {s.cycle}마다 · {won(s.price)} · 다음 배송{" "}
                        {s.active ? fmtDate(s.next) : "일시정지"}
                      </small>
                    </div>
                    <div className="mp-row-right is-btns">
                      <button
                        type="button"
                        className="mp-btn is-light"
                        onClick={() =>
                          patchSubs(
                            subs.map((x) =>
                              x.id === s.id ? { ...x, active: !x.active } : x,
                            ),
                          )
                        }
                      >
                        {s.active ? (
                          <>
                            <Pause size={13} /> 일시정지
                          </>
                        ) : (
                          <>
                            <Play size={13} /> 재개
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        className="mp-icon-del"
                        onClick={() =>
                          patchSubs(subs.filter((x) => x.id !== s.id))
                        }
                        aria-label="해지"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      case "mileage":
        return (
          <section className="mp-card">
            <Head
              title="스노우 마일리지 내역"
              sub="구매 금액의 1% 적립, 후기 작성 시 500P가 추가 적립돼요."
              right={
                <strong className="mp-big">
                  {mileage.toLocaleString("ko-KR")} P
                </strong>
              }
            />
            <ul className="mp-rows is-compact">
              {ledger.map((r, i) => (
                <li key={i}>
                  <div>
                    <b>{r.desc}</b>
                    <small>{r.at ? fmtDate(r.at) : "-"}</small>
                  </div>
                  <div className="mp-row-right">
                    <b className="mp-plus">
                      +{r.amt.toLocaleString("ko-KR")} P
                    </b>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      case "coupons":
        return (
          <section className="mp-card">
            <Head
              title="쿠폰함"
              sub={`사용 가능 쿠폰 ${couponLeft}장 · 쿠폰 번호 예시: SNOW2026, MERRY1225`}
            />
            <form className="mp-inline-form" onSubmit={registerCoupon}>
              <input
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                placeholder="쿠폰 번호를 입력하세요"
              />
              <button className="mp-btn is-dark">쿠폰 등록</button>
            </form>
            <ul className="mp-coupons">
              {coupons.map((c) => (
                <li key={c.id} className={c.used ? "is-used" : ""}>
                  <Ticket size={20} />
                  <div>
                    <b>{c.name}</b>
                    <small>
                      {c.desc} · ~{c.exp}
                    </small>
                  </div>
                  <button
                    type="button"
                    className="mp-btn is-light"
                    disabled={c.used}
                    onClick={() => useCoupon(c.id)}
                  >
                    {c.used ? "사용완료" : "사용하기"}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      case "gift":
        return (
          <section className="mp-card">
            <Head
              title="홀리데이 기프트 카드"
              sub="충전한 금액은 결제 시 사용할 수 있어요. (데모 충전)"
            />
            <div className="mp-giftcard">
              <small>HOLIDAY GIFT CARD</small>
              <strong>{won(gift.balance)}</strong>
              <span>{user.name}</span>
            </div>
            <div className="mp-chips">
              {[10000, 30000, 50000].map((a) => (
                <button
                  key={a}
                  type="button"
                  className="mp-btn is-light"
                  onClick={() => chargeGift(a)}
                >
                  + {won(a)} 충전
                </button>
              ))}
            </div>
          </section>
        );
      case "wish":
        return renderWish();
      case "recent":
        return (
          <section className="mp-block">
            <Head
              title="최근 본 상품"
              sub="최근에 둘러본 상품을 다시 확인해 보세요."
              right={
                recent.length > 0 && (
                  <button
                    type="button"
                    className="mp-more"
                    onClick={() => {
                      save("cm_recent", []);
                      setRecent([]);
                    }}
                  >
                    전체 삭제
                  </button>
                )
              }
            />
            {recent.length === 0 ? (
              <Empty>최근 본 상품이 없어요.</Empty>
            ) : (
              <div className="mp-pgrid">
                {recent.map((r) => (
                  <Fragment key={r.id}>{productCard({ item: r })}</Fragment>
                ))}
              </div>
            )}
          </section>
        );
      case "reviews":
        return (
          <section className="mp-card">
            <Head
              title="작성한 상품 후기"
              sub="배송 완료된 상품에 후기를 남기면 500P가 적립돼요."
            />
            <form className="mp-form" onSubmit={submitReview}>
              <select
                value={revForm.no}
                onChange={(e) => setRevForm({ ...revForm, no: e.target.value })}
              >
                <option value="">
                  후기 작성할 상품 선택 ({reviewable.length}건 가능)
                </option>
                {reviewable.map((o) => (
                  <option key={o.no} value={o.no}>
                    {o.itemName} ({o.no})
                  </option>
                ))}
              </select>
              <div className="mp-stars">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRevForm({ ...revForm, rating: n })}
                    aria-label={`${n}점`}
                  >
                    <Star
                      size={22}
                      fill={n <= revForm.rating ? "currentColor" : "none"}
                    />
                  </button>
                ))}
              </div>
              <textarea
                rows={3}
                value={revForm.text}
                onChange={(e) =>
                  setRevForm({ ...revForm, text: e.target.value })
                }
                placeholder="상품은 어떠셨나요? (5자 이상)"
              />
              <button className="mp-btn is-dark">후기 등록</button>
            </form>
            {reviews.length === 0 ? (
              <Empty>작성한 후기가 없어요.</Empty>
            ) : (
              <ul className="mp-rows">
                {reviews.map((r) => (
                  <li key={r.no}>
                    {r.img ? (
                      <img src={r.img} alt="" />
                    ) : (
                      <span className="mp-thumb-ph">
                        <Star size={20} />
                      </span>
                    )}
                    <div>
                      <b>{r.name}</b>
                      <span className="mp-rate">
                        {"★".repeat(r.rating)}
                        {"☆".repeat(5 - r.rating)}
                      </span>
                      <small>{r.text}</small>
                    </div>
                    <div className="mp-row-right is-btns">
                      <small>{fmtDate(r.at)}</small>
                      <button
                        type="button"
                        className="mp-icon-del"
                        onClick={() => delReview(r.no)}
                        aria-label="삭제"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      case "inquiry":
        return (
          <section className="mp-card">
            <Head
              title="1:1 홀리데이 문의 내역"
              sub="배송, 포장, 사이즈 등 궁금한 점을 남겨주세요."
            />
            <form className="mp-form" onSubmit={submitInq}>
              <input
                value={inqForm.title}
                onChange={(e) =>
                  setInqForm({ ...inqForm, title: e.target.value })
                }
                placeholder="문의 제목"
              />
              <textarea
                rows={3}
                value={inqForm.body}
                onChange={(e) =>
                  setInqForm({ ...inqForm, body: e.target.value })
                }
                placeholder="문의 내용을 입력하세요"
              />
              <button className="mp-btn is-dark">문의 등록</button>
            </form>
            {inqs.length === 0 ? (
              <Empty>등록한 문의가 없어요.</Empty>
            ) : (
              <ul className="mp-inqs">
                {inqs.map((q) => {
                  const answered = now - q.at > 8000;
                  return (
                    <li key={q.id}>
                      <div className="mp-inq-head">
                        <b>{q.title}</b>
                        <i
                          className={`mp-pill ${answered ? "is-done" : "is-paid"}`}
                        >
                          {answered ? "답변완료" : "답변대기"}
                        </i>
                      </div>
                      <p>{q.body}</p>
                      {answered && (
                        <p className="mp-answer">
                          🎅 산타 도우미: 문의 주셔서 감사합니다. 확인 후
                          영업시간 내 안내드릴게요. (데모 자동답변)
                        </p>
                      )}
                      <small>{fmtDate(q.at)}</small>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      case "address":
        return (
          <section className="mp-card">
            <Head
              title="배송지 관리"
              right={
                <button
                  type="button"
                  className="mp-btn is-dark"
                  onClick={() =>
                    setAddrForm({
                      label: "",
                      receiver: user.name,
                      phone: "",
                      addr: "",
                    })
                  }
                >
                  <Plus size={14} /> 새 배송지 추가
                </button>
              }
            />
            {addrForm && (
              <form className="mp-form" onSubmit={submitAddr}>
                <div className="mp-two">
                  <input
                    placeholder="배송지명 (예: 우리집)"
                    value={addrForm.label}
                    onChange={(e) =>
                      setAddrForm({ ...addrForm, label: e.target.value })
                    }
                  />
                  <input
                    placeholder="받는 분"
                    value={addrForm.receiver}
                    onChange={(e) =>
                      setAddrForm({ ...addrForm, receiver: e.target.value })
                    }
                  />
                </div>
                <input
                  placeholder="연락처 (010-0000-0000)"
                  value={addrForm.phone}
                  onChange={(e) =>
                    setAddrForm({ ...addrForm, phone: e.target.value })
                  }
                />
                <input
                  placeholder="주소를 입력하세요"
                  value={addrForm.addr}
                  onChange={(e) =>
                    setAddrForm({ ...addrForm, addr: e.target.value })
                  }
                />
                <div className="mp-chips">
                  <button className="mp-btn is-dark">저장</button>
                  <button
                    type="button"
                    className="mp-btn is-light"
                    onClick={() => setAddrForm(null)}
                  >
                    취소
                  </button>
                </div>
              </form>
            )}
            <ul className="mp-rows">
              {addresses.map((a) => (
                <li key={a.id}>
                  <span className="mp-thumb-ph">
                    <MapPin size={20} />
                  </span>
                  <div>
                    <b>
                      {a.label}{" "}
                      {a.isDefault && (
                        <i className="mp-pill is-done">기본 배송지</i>
                      )}
                    </b>
                    <small>
                      {a.receiver} · {a.phone || "연락처 없음"}
                    </small>
                    <small>{a.addr}</small>
                  </div>
                  <div className="mp-row-right is-btns">
                    {!a.isDefault && (
                      <button
                        type="button"
                        className="mp-btn is-light"
                        onClick={() =>
                          persistAddr(
                            addresses.map((x) => ({
                              ...x,
                              isDefault: x.id === a.id,
                            })),
                          )
                        }
                      >
                        기본 설정
                      </button>
                    )}
                    <button
                      type="button"
                      className="mp-btn is-light"
                      onClick={() => setAddrForm({ ...a })}
                    >
                      수정
                    </button>
                    <button
                      type="button"
                      className="mp-icon-del"
                      onClick={() =>
                        persistAddr(
                          addresses
                            .filter((x) => x.id !== a.id)
                            .map((x, i, arr) =>
                              a.isDefault && i === 0
                                ? { ...x, isDefault: true }
                                : x,
                            ),
                        )
                      }
                      aria-label="삭제"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      case "profile":
        return (
          <section className="mp-card">
            <Head title="회원정보 수정" />
            <form className="mp-form is-narrow" onSubmit={saveProfile}>
              <label>
                이름
                <input
                  value={profileForm.name}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, name: e.target.value })
                  }
                />
              </label>
              <label>
                이메일
                <input
                  value={
                    user.provider === "kakao"
                      ? "카카오 계정으로 가입"
                      : user.email
                  }
                  disabled
                />
              </label>
              <label>
                연락처
                <input
                  value={profileForm.phone}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, phone: e.target.value })
                  }
                  placeholder="010-0000-0000"
                />
              </label>
              <button className="mp-btn is-dark">정보 저장</button>
            </form>
          </section>
        );
      case "refund":
        return (
          <section className="mp-card">
            <Head
              title="환불 계좌 관리"
              sub="취소·반품 시 환불받을 계좌를 등록해 주세요."
            />
            <form className="mp-form is-narrow" onSubmit={saveRefund}>
              <label>
                은행
                <select
                  value={refundForm.bank}
                  onChange={(e) =>
                    setRefundForm({ ...refundForm, bank: e.target.value })
                  }
                >
                  {[
                    "국민은행",
                    "신한은행",
                    "우리은행",
                    "하나은행",
                    "농협은행",
                    "카카오뱅크",
                    "토스뱅크",
                  ].map((b) => (
                    <option key={b}>{b}</option>
                  ))}
                </select>
              </label>
              <label>
                계좌번호
                <input
                  inputMode="numeric"
                  value={refundForm.no}
                  onChange={(e) =>
                    setRefundForm({ ...refundForm, no: e.target.value })
                  }
                  placeholder="- 없이 숫자만"
                />
              </label>
              <label>
                예금주
                <input
                  value={refundForm.holder}
                  onChange={(e) =>
                    setRefundForm({ ...refundForm, holder: e.target.value })
                  }
                />
              </label>
              <div className="mp-chips">
                <button className="mp-btn is-dark">
                  {refund ? "계좌 변경" : "계좌 등록"}
                </button>
                {refund && (
                  <button
                    type="button"
                    className="mp-btn is-light"
                    onClick={() => {
                      setRefund(null);
                      save("cm_refund", null);
                      setRefundForm({
                        bank: "국민은행",
                        no: "",
                        holder: user.name,
                      });
                    }}
                  >
                    삭제
                  </button>
                )}
              </div>
            </form>
          </section>
        );
      case "password":
        return (
          <section className="mp-card">
            <Head title="비밀번호 변경" />
            {user.provider === "kakao" ? (
              <Empty>
                카카오 계정으로 가입하셨어요. 별도 비밀번호 없이 카카오
                로그인으로 이용할 수 있어요.
              </Empty>
            ) : (
              <form className="mp-form is-narrow" onSubmit={savePw}>
                <label>
                  현재 비밀번호
                  <input
                    type="password"
                    value={pw.cur}
                    onChange={(e) => setPw({ ...pw, cur: e.target.value })}
                  />
                </label>
                <label>
                  새 비밀번호 (6자 이상)
                  <input
                    type="password"
                    value={pw.next}
                    onChange={(e) => setPw({ ...pw, next: e.target.value })}
                  />
                </label>
                <label>
                  새 비밀번호 확인
                  <input
                    type="password"
                    value={pw.cfm}
                    onChange={(e) => setPw({ ...pw, cfm: e.target.value })}
                  />
                </label>
                <button className="mp-btn is-dark">비밀번호 변경</button>
              </form>
            )}
          </section>
        );
      default:
        return null;
    }
  };

  return (
    <div className="mp-backdrop">
      <main className="mp-page">
        <nav className="mp-crumb" aria-label="breadcrumb">
          <button type="button" onClick={onClose}>
            <Home size={12} /> 홈
          </button>{" "}
          / <span>마이페이지 (나의 정보)</span>
        </nav>

        <div className="mp-title-row">
          <div>
            <span className="mp-lounge">
              <Crown size={12} /> YULETIDE HEARTH VIP LOUNGE
            </span>
            <h1>{tab === "home" ? "마이페이지" : TAB_TITLES[tab]}</h1>
            <p>
              <b>{user.name}</b> 님의 따뜻한 홀리데이 멤버십 공간입니다. 올겨울
              따스한 온기를 전해드릴게요.
            </p>
          </div>
          <div className="mp-live-mini">
            <span className="mp-live-ico">
              <Truck size={16} />
            </span>
            <div>
              <small>실시간 배송 진행</small>
              <b>
                {activeOrder
                  ? "루돌프 특급 썰매 비행 중"
                  : "진행 중인 배송 없음"}
              </b>
            </div>
          </div>
        </div>

        <div className="mp-layout">
          <aside className="mp-side">
            <div className="mp-profile">
              <div className="mp-avatar">
                <User size={26} />
              </div>
              <div className="mp-pinfo">
                <h2>
                  {user.name} <small>님</small>
                  <span className="mp-grade">
                    <Star size={10} fill="currentColor" /> VIP {grade.name}
                  </span>
                </h2>
                <p>
                  🎄{" "}
                  {grade.name === "Winter Green"
                    ? "스노우 트리 등급"
                    : "스노우 트리 등급 (VIP 혜택 적용)"}
                </p>
                <small>{grade.desc}</small>
              </div>
            </div>
            <div className="mp-stats">
              <button type="button" onClick={() => setTab("mileage")}>
                <small>스노우 마일리지</small>
                <b>{mileage.toLocaleString("ko-KR")} P</b>
              </button>
              <button type="button" onClick={() => setTab("coupons")}>
                <small>보유 쿠폰</small>
                <b className="is-red">{couponLeft} 장</b>
              </button>
              <button type="button" onClick={() => setTab("wish")}>
                <small>위시리스트</small>
                <b>{wish.length} 개</b>
              </button>
            </div>

            <nav className="mp-menu" aria-label="마이페이지 메뉴">
              <button
                type="button"
                className={
                  "mp-menu-home" + (tab === "home" ? " is-active" : "")
                }
                onClick={() => setTab("home")}
              >
                <Home size={15} /> 마이페이지 홈
              </button>
              {MENU.map((g) => (
                <div className="mp-group" key={g.title}>
                  <h4>{g.title}</h4>
                  {g.items.map(([key, label, Icon]) => (
                    <button
                      key={key}
                      type="button"
                      className={tab === key ? "is-active" : ""}
                      onClick={() => setTab(key)}
                    >
                      <Icon size={15} />
                      <span>{label}</span>
                      <em
                        className={
                          key === "orders" && shippingCount ? "is-badge" : ""
                        }
                      >
                        {meta[key]}
                      </em>
                    </button>
                  ))}
                </div>
              ))}
              <div className="mp-group">
                <button type="button" onClick={() => onOpenView?.("cart")}>
                  <ShoppingCart size={15} />
                  <span>장바구니</span>
                  <em>{cartCount}</em>
                </button>
                <button type="button" onClick={onLogout} className="is-logout">
                  <LogOut size={15} />
                  <span>로그아웃</span>
                  <em>고객번호 #{String(user.email).length * 1021}</em>
                </button>
              </div>
            </nav>

            <div className="mp-promo">
              <b>
                <Gift size={14} /> 크리스마스 무료 선물 포장 서비스
              </b>
              <p>
                모든 주문 건에 세인트 니콜라스 시그니처 엠보싱 틴케이스 &amp;
                붉은 벨벳 리본 포장이 무료로 제공됩니다.
              </p>
              <button type="button" onClick={() => setTab("inquiry")}>
                기프트 카드 메세지 작성 안내 <ArrowRight size={12} />
              </button>
            </div>
          </aside>

          <div className="mp-content">{renderTab()}</div>
        </div>

        {msg && (
          <div className="mp-toast" role="status">
            ✓ {msg}
          </div>
        )}
      </main>
    </div>
  );
}
