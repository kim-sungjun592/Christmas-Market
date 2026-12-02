import { useEffect, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Gift,
  Heart,
  Minus,
  Package,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingCart,
  Truck,
} from "lucide-react";
import "./ProductDetail.css";

/* ───────── 설정값 (ProductCheckout.jsx 와 같은 규칙) ───────── */
const SEASON_RATE = 0.2; // 홀리데이 시즌 할인율
const FREE_SHIP_FROM = 50000; // 할인 후 금액이 이 이상이면 배송비 무료
const SHIP_FEE = 3000;
const MAX_QTY = 20;

const won = (n) => `${Math.round(n).toLocaleString("ko-KR")}원`;

/* 카테고리별 소개 문구 (상품마다 따로 쓰고 싶으면 ITEM_NOTES 에 id로 추가) */
const CATEGORY_NOTES = {
  리빙: {
    lead: "집 안 곳곳에 겨울 분위기를 더해주는 홈 데코 아이템이에요.",
    points: [
      "식탁, 선반, 창가 어디에 두어도 어울리는 크리스마스 무드",
      "연말 홈파티나 집들이 선물로 고르기 좋아요",
      "선물 포장 무료 · 손편지 카드 동봉 가능",
    ],
  },
  패션: {
    lead: "포근한 겨울 코디에 크리스마스 포인트를 더해주는 아이템이에요.",
    points: [
      "데일리로도, 시즌 파티에서도 활용하기 좋아요",
      "가족·친구에게 나눠주는 소소한 선물로 인기",
      "선물 포장 무료 · 손편지 카드 동봉 가능",
    ],
  },
  선물: {
    lead: "받는 분께 마음을 전하기 좋은 크리스마스 기프트예요.",
    points: [
      "시그니처 틴케이스 · 리본 포장으로 바로 선물 가능",
      "손편지 카드를 함께 보낼 수 있어요",
      "선물 받는 분 주소로 직접 배송 가능",
    ],
  },
  트리: {
    lead: "거실과 공간을 크리스마스로 바꿔주는 트리 컬렉션이에요.",
    points: [
      "공간 크기에 맞춰 미니부터 대형까지 고를 수 있어요",
      "조명·오너먼트와 함께 연출하기 좋은 시즌 대표 아이템",
      "대형 트리 제작 · 공간 연출은 고객센터로 문의해 주세요",
    ],
  },
};
const DEFAULT_NOTE = {
  lead: "올겨울 크리스마스 마켓에서 엄선한 시즌 아이템이에요.",
  points: [
    "크리스마스 분위기를 더해주는 시즌 한정 구성",
    "선물 포장 무료 · 손편지 카드 동봉 가능",
    "자세한 구성은 상품 이미지와 고객센터에서 확인할 수 있어요",
  ],
};
const ITEM_NOTES = {
  // 예) 1: { lead: "...", points: ["...", "..."] },
};

export default function ProductDetail({
  item,
  products = [],
  wished = false,
  onBack,
  onAddCart,
  onBuyNow,
  onToggleWish,
  onSelectRelated,
}) {
  const [qty, setQty] = useState(1);
  const [imgFailed, setImgFailed] = useState(false);
  const [tab, setTab] = useState("info"); // info | ship

  // 다른 상품(관련 상품 등)으로 바뀌면 처음 상태로
  useEffect(() => {
    setQty(1);
    setImgFailed(false);
    setTab("info");
    window.scrollTo({ top: 0 });
  }, [item.id]);

  const note = ITEM_NOTES[item.id] || CATEGORY_NOTES[item.cat] || DEFAULT_NOTE;

  /* 금액 (결제 페이지와 같은 계산식) */
  const unitSale = item.price - Math.floor(item.price * SEASON_RATE);
  const subtotal = item.price * qty;
  const afterSeason = subtotal - Math.floor(subtotal * SEASON_RATE);
  const freeShip = afterSeason >= FREE_SHIP_FROM;
  const off = Math.round(SEASON_RATE * 100);

  const changeQty = (d) => setQty((q) => Math.min(MAX_QTY, Math.max(1, q + d)));

  const info = { name: item.name, price: item.price, img: item.img };

  const related = products
    .filter((p) => p.cat === item.cat && p.id !== item.id)
    .slice(0, 4);

  return (
    <div className="pd-page">
      <div className="pd-wrap">
        <nav className="pd-crumb" aria-label="현재 위치">
          <button type="button" className="pd-back" onClick={onBack}>
            <ChevronLeft size={15} /> 돌아가기
          </button>
          <span className="pd-trail">
            HOLIDAY MARKET <ChevronRight size={12} />
            {item.cat && (
              <>
                {item.cat} <ChevronRight size={12} />
              </>
            )}
            <b>{item.name}</b>
          </span>
        </nav>

        <div className="pd-main">
          {/* ───── 좌측: 상품 이미지 ───── */}
          <div className="pd-media">
            <div className="pd-img">
              {item.img && !imgFailed ? (
                <img
                  src={item.img}
                  alt={item.name}
                  onError={() => setImgFailed(true)}
                />
              ) : (
                <Gift size={56} />
              )}
              <button
                type="button"
                className={"pd-wish" + (wished ? " is-active" : "")}
                onClick={() => onToggleWish?.(item.id, info)}
                aria-label={wished ? "찜 해제" : "찜하기"}
                aria-pressed={wished}
              >
                <Heart size={20} fill={wished ? "currentColor" : "none"} />
              </button>
            </div>
          </div>

          {/* ───── 우측: 상품 정보 · 구매 ───── */}
          <section className="pd-buy" aria-labelledby="pd-title">
            <p className="pd-badges">
              {item.cat && <span className="b-gold">{item.cat}</span>}
              {SEASON_RATE > 0 && <span className="b-red">{off}% SALE</span>}
            </p>
            <h1 id="pd-title">{item.name}</h1>
            {item.desc && <p className="pd-desc">{item.desc}</p>}

            <div className="pd-price">
              {SEASON_RATE > 0 && (
                <p className="pd-price-old">
                  <del>{won(item.price)}</del>
                  <em>{off}%</em>
                </p>
              )}
              <p className="pd-price-now">
                {unitSale.toLocaleString("ko-KR")}
                <small>원</small>
              </p>
              <p className="pd-price-note">
                쿠폰 · 스노우 마일리지는 결제 단계에서 적용돼요
              </p>
            </div>

            <ul className="pd-perks">
              <li>
                <Truck size={15} />
                <span>
                  할인 후 {won(FREE_SHIP_FROM)} 이상 무료배송 (미만{" "}
                  {won(SHIP_FEE)})
                </span>
              </li>
              <li>
                <Package size={15} />
                <span>시그니처 레드 리본 &amp; 틴케이스 포장 무료</span>
              </li>
              <li>
                <Gift size={15} />
                <span>크리스마스 손편지 카드 작성 가능</span>
              </li>
            </ul>

            <div className="pd-qty-row">
              <span className="pd-label">수량</span>
              <div className="pd-qty" aria-label="수량">
                <button
                  type="button"
                  onClick={() => changeQty(-1)}
                  disabled={qty <= 1}
                  aria-label="수량 줄이기"
                >
                  <Minus size={14} />
                </button>
                <span>{qty}</span>
                <button
                  type="button"
                  onClick={() => changeQty(1)}
                  disabled={qty >= MAX_QTY}
                  aria-label="수량 늘리기"
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>

            <div className="pd-total">
              <span>총 상품 금액 ({qty}개)</span>
              <strong>
                {afterSeason.toLocaleString("ko-KR")}
                <small>원</small>
              </strong>
            </div>
            <p className={"pd-ship-note" + (freeShip ? " is-free" : "")}>
              {freeShip
                ? "무료배송 대상이에요"
                : `${won(FREE_SHIP_FROM - afterSeason)} 더 담으면 무료배송`}
            </p>

            <div className="pd-actions">
              <button
                type="button"
                className="pd-btn is-ghost"
                onClick={() => onAddCart?.(item.id, info, qty)}
              >
                <ShoppingCart size={16} /> 장바구니 담기
              </button>
              <button
                type="button"
                className="pd-btn is-solid"
                onClick={() => onBuyNow?.(item, qty)}
              >
                바로 결제하기
              </button>
            </div>

            <p className="pd-trust">
              <span>
                <ShieldCheck size={13} /> TLS 1.3 암호화 보호
              </span>
              <span>
                <RotateCcw size={13} /> 수령 후 60일 교환 · 반품
              </span>
            </p>
          </section>
        </div>

        {/* ───── 상세 정보 탭 ───── */}
        <section className="pd-detail" aria-label="상품 상세 정보">
          <div className="pd-tabs" role="tablist">
            {[
              ["info", "상품 정보"],
              ["ship", "배송 · 교환 · 반품"],
            ].map(([k, l]) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={tab === k}
                className={tab === k ? "is-on" : ""}
                onClick={() => setTab(k)}
              >
                {l}
              </button>
            ))}
          </div>

          {tab === "info" ? (
            <div className="pd-panel">
              <h2>{item.name}</h2>
              <p className="pd-lead">{note.lead}</p>
              <ul className="pd-points">
                {note.points.map((t) => (
                  <li key={t}>
                    <Check size={14} /> {t}
                  </li>
                ))}
              </ul>

              <table className="pd-spec">
                <tbody>
                  {item.cat && (
                    <tr>
                      <th>카테고리</th>
                      <td>{item.cat}</td>
                    </tr>
                  )}
                  <tr>
                    <th>정상가</th>
                    <td>{won(item.price)}</td>
                  </tr>
                  {SEASON_RATE > 0 && (
                    <tr>
                      <th>시즌 할인</th>
                      <td>
                        {off}% 할인가 {won(unitSale)}
                      </td>
                    </tr>
                  )}
                  <tr>
                    <th>배송비</th>
                    <td>
                      할인 후 {won(FREE_SHIP_FROM)} 이상 무료 / 미만{" "}
                      {won(SHIP_FEE)}
                    </td>
                  </tr>
                  <tr>
                    <th>포장</th>
                    <td>시그니처 틴케이스 · 내추럴 크라프트 중 선택 (무료)</td>
                  </tr>
                </tbody>
              </table>
            </div>
          ) : (
            <div className="pd-panel">
              <h2>배송 안내</h2>
              <ul className="pd-plain">
                <li>안심 우체국 택배로 안전하게 포장해 발송해요.</li>
                <li>
                  크리스마스 이브 전 도착을 목표로 출고하며, 연말에는 택배량이
                  많아 하루 이틀 늦어질 수 있어요.
                </li>
                <li>
                  선물 받는 분 주소로 직접 보내는 &lsquo;선물로 직접
                  보내기&rsquo;를 결제 단계에서 선택할 수 있어요.
                </li>
              </ul>
              <h2>교환 · 반품 안내</h2>
              <ul className="pd-plain">
                <li>
                  수령 후 60일 이내 교환·반품이 가능해요. (맞춤 제작 상품 제외)
                </li>
                <li>
                  단순 변심은 반품 배송비가 부과될 수 있고, 상품 불량·오배송은
                  무료로 처리해 드려요.
                </li>
                <li>
                  대형 트리 및 공간 연출 문의는 고객센터(02-1234-5678)로 연락해
                  주세요.
                </li>
              </ul>
            </div>
          )}
        </section>

        {/* ───── 같은 카테고리 상품 ───── */}
        {related.length > 0 && (
          <section className="pd-related" aria-label="함께 보면 좋은 상품">
            <h2>같은 카테고리 다른 상품</h2>
            <div className="pd-rel-grid">
              {related.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="pd-rel-card"
                  onClick={() => onSelectRelated?.(p.id)}
                >
                  <span className="pd-rel-img">
                    <img src={p.img} alt={p.name} loading="lazy" />
                  </span>
                  <span className="pd-rel-name">{p.name}</span>
                  <strong>{won(p.price)}</strong>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
