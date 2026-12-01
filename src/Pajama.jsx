import { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  Clock,
  Gift,
  Heart,
  Plus,
  ShieldCheck,
  Truck,
} from "lucide-react";
import "./pajama.css";

/* ============================================================
   ✏️ 이미지 설정 — 이미지를 넣거나 바꾸고 싶으면 여기만 수정하세요!
   ------------------------------------------------------------
   · 이미지 파일은 public 폴더에 넣으면 돼요. (예: public/wear1.png)
   · 왼쪽 숫자 = 상품 번호, 오른쪽 = 파일명
   · 파일명 대신 "/경로.png" 나 "https://..." 주소를 써도 돼요
   · 파일이 아직 없으면 "이미지 준비중" 박스가 대신 보여요 (에러 안 나요)
   ============================================================ */
const WEAR_IMG_DIR = "/img/pajama/"; // 파일명 앞에 붙는 폴더 (public 폴더 기준)

const WEAR_IMAGES = {
  // THEME 1. 올인원 시그니처 베스트
  1: "wear1.png",
  2: "wear2.png",
  3: "wear3.png",
  4: "wear4.png",
  // THEME 2. 패밀리 & 키즈 루돌프 파자마
  5: "wear5.png",
  6: "wear6.png",
  7: "wear7.png",
  8: "wear8.png",
  // THEME 3. 커플 시밀러룩 타탄 체크
  9: "wear9.png",
  10: "wear10.png",
  11: "wear11.png",
  12: "wear12.png",
  // THEME 4. 노르딕 자카드 니트 & 수면웨어
  13: "wear13.png",
  14: "wear14.png",
  15: "wear15.png",
  16: "wear16.png",
  // THEME 5. 프리미엄 극세사 홈웨어 & 로브
  17: "wear17.png",
  18: "wear18.png",
  19: "wear19.png",
  20: "wear20.png",
  // THEME 6. 포레스트 그린 플리스 셋업
  21: "wear21.png",
  22: "wear22.png",
  23: "wear23.png",
  24: "wear24.png",
};

// 큰 화보/배너 이미지 (선택) — 비워두면("") 디자인된 배경이 대신 나와요
const ART_IMAGES = {
  hero: "/img/pajama/hero1.png", // THEME 1 상단 올인원 그랜드 히어로 배너
  story: "/img/pajama/hero2.png", // THEME 2 왼쪽 대형 스토리 화보
  editorial: "/img/pajama/hero3.png", // THEME 3 상단 타탄 체크 에디토리얼 배너
};

/* ============================================================
   ✏️ 이벤트 / 텍스트 설정
   ============================================================ */
// 미드 브릿지 이벤트 카운트다운 종료 시각
const EVENT_END_AT = "2026-12-24T23:59:59+09:00";

const HERO = {
  eyebrow: "2026 HOLIDAY PAJAMA & LOUNGEWEAR",
  title: "2026 홀리데이 파자마 & 슬립웨어\n6대 테마 올인원 그랜드 기획전",
  chips: ["🎀 무료 선물포장", "🎟 15% 쿠폰팩", "🎅 산타 특급 익일출고"],
};

const THEMES = [
  {
    no: 1,
    jump: "#1. 올인원 베스트",
    eyebrow: "THEME 1",
    title: "올인원 시그니처 베스트 셀렉션",
    sub: "이번 시즌 가장 많이 선택받은 홀리데이 파자마 TOP 4",
  },
  {
    no: 2,
    jump: "#2. 패밀리 & 키즈",
    eyebrow: "THEME 2",
    title: "패밀리 & 키즈 루돌프 파자마",
    sub: "아이부터 어른까지, 온 가족이 함께 입는 루돌프 컬렉션",
  },
  {
    no: 3,
    jump: "#3. 커플 타탄 체크",
    hot: true,
    eyebrow: "THEME 3",
    title: "커플 시밀러룩 타탄 체크 컬렉션",
    sub: "클래식 레드 & 그린 타탄으로 완성하는 커플 파자마 & 롱 원피스",
  },
  {
    no: 4,
    jump: "#4. 노르딕 자카드",
    eyebrow: "THEME 4",
    title: "노르딕 자카드 니트 & 수면웨어",
    sub: "눈꽃 무늬 니트와 포근한 룸슈즈로 만드는 겨울 라운지룩",
  },
  {
    no: 5,
    jump: "#5. 프리미엄 극세사",
    eyebrow: "THEME 5",
    title: "프리미엄 극세사 홈웨어 & 로브",
    sub: "구름처럼 포근한 극세사 파자마 & 호텔 숄칼라 로브",
  },
  {
    no: 6,
    jump: "#6. 포레스트 그린 플리스",
    eyebrow: "THEME 6",
    title: "포레스트 그린 플리스 셋업",
    sub: "집 안에서도, 가벼운 외출에도 — 한정판 플리스 에디션",
  },
];

/* ============================================================
   ✏️ 상품 정보 — [테마번호, 이름, 분류, 판매가, 정가, 설명, 추가옵션]
   · 상품 번호는 아래 순서(1~24)이고, 이미지는 위의 WEAR_IMAGES 번호와 연결돼요
   · 할인율(%)은 판매가/정가로 자동 계산돼요
   · 추가옵션: stock(잔여수량), scene("indoor" | "outdoor")
   ============================================================ */
const RAW = [
  // ----- THEME 1 -----
  [
    1,
    "루돌프 패밀리 플란넬 파자마",
    "패밀리",
    39900,
    59000,
    "온 가족이 입는 포근한 플란넬 셋업",
  ],
  [
    1,
    "로열 타탄 체크 커플 파자마",
    "커플",
    45900,
    69000,
    "클래식 레드 & 그린 타탄 플란넬",
  ],
  [
    1,
    "눈꽃 노르딕 자카드 니트 세트",
    "노르딕",
    52900,
    79000,
    "눈꽃 무늬 자카드 니트 라운지 세트",
  ],
  [
    1,
    "프리미엄 극세사 홈웨어 세트",
    "극세사",
    36900,
    54000,
    "구름처럼 부드러운 극세사 파자마",
  ],
  // ----- THEME 2 -----
  [
    2,
    "루돌프 키즈 원피스 파자마",
    "키즈",
    29900,
    42000,
    "아이 피부에 순한 순면 원피스형",
  ],
  [
    2,
    "아빠 루돌프 플란넬 상하복",
    "패밀리",
    34900,
    49000,
    "넉넉한 핏의 플란넬 상하복",
  ],
  [
    2,
    "엄마 루돌프 롱 슬립 파자마",
    "패밀리",
    34900,
    49000,
    "여유로운 롱 기장 슬립 파자마",
  ],
  [
    2,
    "베이비 루돌프 우주복",
    "베이비",
    24900,
    35000,
    "첫 성탄을 위한 부드러운 우주복",
  ],
  // ----- THEME 3 -----
  [
    3,
    "로열 타탄 커플 파자마 (남성)",
    "커플",
    49900,
    72000,
    "타탄 체크 플란넬 상하복",
  ],
  [
    3,
    "로열 타탄 커플 파자마 (여성)",
    "커플",
    49900,
    72000,
    "타탄 체크 플란넬 상하복",
  ],
  [
    3,
    "타탄 체크 로브 & 슬리퍼 세트",
    "로브",
    59900,
    85000,
    "로브와 슬리퍼를 함께 담은 세트",
  ],
  [
    3,
    "타탄 플란넬 롱 원피스",
    "원피스",
    55900,
    80000,
    "발목까지 내려오는 롱 원피스 잠옷",
  ],
  // ----- THEME 4 -----
  [
    4,
    "눈꽃 자카드 니트 스웨터",
    "노르딕",
    49900,
    72000,
    "도톰한 눈꽃 자카드 니트",
  ],
  [
    4,
    "노르딕 니트 라운지 세트",
    "노르딕",
    59900,
    88000,
    "상하복 니트 라운지 웨어",
  ],
  [
    4,
    "포근 양털 룸슈즈",
    "룸슈즈",
    19900,
    28000,
    "발끝까지 따뜻한 양털 룸슈즈",
  ],
  [
    4,
    "자카드 니트 룸삭스 3족 세트",
    "룸삭스",
    12900,
    18000,
    "선물하기 좋은 3족 세트",
  ],
  // ----- THEME 5 -----
  [
    5,
    "극세사 포근 파자마 셋업",
    "극세사",
    42900,
    62000,
    "입는 순간 포근한 극세사 셋업",
  ],
  [
    5,
    "호텔 숄칼라 극세사 로브",
    "로브",
    54900,
    79000,
    "호텔식 숄칼라 디자인 로브",
  ],
  [
    5,
    "구름 극세사 라운지 세트",
    "극세사",
    46900,
    68000,
    "가볍고 따뜻한 라운지 세트",
  ],
  [
    5,
    "프리미엄 극세사 커플 로브",
    "로브",
    79900,
    115000,
    "둘이 함께 입는 커플 로브 세트",
  ],
  // ----- THEME 6 -----
  [
    6,
    "포레스트 그린 플리스 집업",
    "플리스",
    44900,
    65000,
    "가벼운 외출에도 좋은 집업",
    { stock: 12, scene: "outdoor" },
  ],
  [
    6,
    "포레스트 그린 플리스 조거 팬츠",
    "플리스",
    36900,
    54000,
    "집에서도 밖에서도 편한 조거",
    { stock: 8, scene: "outdoor" },
  ],
  [
    6,
    "플리스 후드 가운",
    "플리스",
    59900,
    86000,
    "집 안에서 걸치는 포근한 후드 가운",
    { stock: 5, scene: "indoor" },
  ],
  [
    6,
    "플리스 대형 블랭킷",
    "블랭킷",
    32900,
    48000,
    "소파 위에서 덮는 대형 블랭킷",
    { stock: 21, scene: "indoor" },
  ],
];

const PRODUCTS = RAW.map(([theme, name, cat, price, orig, desc, extra], i) => ({
  id: 200 + i + 1, // 장바구니/찜에서 쓰는 번호 (기존 상품 번호와 겹치지 않게 201~224)
  n: i + 1,
  theme,
  name,
  cat,
  price,
  orig,
  desc,
  file: WEAR_IMAGES[i + 1] || "",
  ...(extra || {}),
}));

const byTheme = (no) => PRODUCTS.filter((p) => p.theme === no);

const REVIEWS = [
  // ※ 예시 문구입니다. 실제 후기가 생기면 교체하세요.
  {
    who: "김*연 VIP",
    text: "촉감이 정말 구름 같아요. 선물용으로 한 번 더 주문했어요.",
  },
  {
    who: "이*준 VIP",
    text: "로브가 호텔 것처럼 두툼하고 포근해서 겨울 내내 입어요.",
  },
  {
    who: "박*영 VIP",
    text: "포장이 고급스러워서 부모님께 드렸더니 너무 좋아하셨어요.",
  },
];

const GIFT_CARDS = [
  {
    icon: Gift,
    title: "시그니처 레드 리본 & 왁스 실링 패키지",
    desc: "모든 주문에 레드 리본과 왁스 실링 선물 포장을 무료로 드려요.",
  },
  {
    icon: Truck,
    title: "산타 익일 직배송 보장제",
    desc: "주문 다음 날 도착! 전국 어디든 무료 배송으로 보내드려요.",
  },
  {
    icon: ShieldCheck,
    title: "100% 프리미엄 코마사 안심 보증",
    desc: "OEKO-TEX 인증 원단만 사용해 피부에 닿는 순간까지 안심이에요.",
  },
];

/* ============================================================
   공통 유틸 / 작은 컴포넌트
   ============================================================ */
const won = (n) => n.toLocaleString("ko-KR") + "원";
const off = (p) => Math.round((1 - p.price / p.orig) * 100);

const resolveImg = (file) => {
  if (!file) return "";
  return /^(\/|https?:\/\/|data:)/.test(file) ? file : WEAR_IMG_DIR + file;
};

// 이미지가 없거나 불러오지 못하면 "이미지 준비중" 박스를 보여줌
function WearImg({ file, alt }) {
  const [failed, setFailed] = useState(false);
  const src = resolveImg(file);

  useEffect(() => setFailed(false), [src]);

  if (!src || failed) {
    return (
      <div className="pj-ph">
        <span>이미지 준비중</span>
        {file && <code>public/{file}</code>}
      </div>
    );
  }
  return (
    <img
      src={src}
      data-src={file}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

function useCountdown(endAt) {
  const calc = () => Math.max(0, new Date(endAt).getTime() - Date.now());
  const [left, setLeft] = useState(calc);
  useEffect(() => {
    const t = setInterval(() => setLeft(calc()), 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endAt]);
  const s = Math.floor(left / 1000);
  return {
    d: Math.floor(s / 86400),
    h: Math.floor((s % 86400) / 3600),
    m: Math.floor((s % 3600) / 60),
    s: s % 60,
    done: left <= 0,
  };
}

/* ============================================================
   상품 카드 (4열 그리드용 / 가로형 리스트용 공통 동작)
   ============================================================ */
function useCardActions(p, { onAdd, onBuy, onToggleWish }) {
  const src = resolveImg(p.file);
  const info = { name: p.name, price: p.price, img: src };
  return {
    wish: (e) => {
      e.stopPropagation();
      onToggleWish?.(p.id, info);
    },
    add: (e) => {
      e.stopPropagation();
      onAdd?.(p.id, info);
    },
    buy: (e) => {
      if (e.type === "keydown" && e.key !== "Enter") return;
      e.preventDefault();
      onBuy?.(p.id, { ...info, cat: p.cat, desc: p.desc });
    },
  };
}

function ProductCard({ p, rank, wished, dim, showStock, ...handlers }) {
  const act = useCardActions(p, handlers);
  return (
    <article className={`pj-card${dim ? " is-dim" : ""}`}>
      <div
        className="pj-card-img"
        role="button"
        tabIndex={0}
        aria-label={`${p.name} 바로 구매`}
        onClick={act.buy}
        onKeyDown={act.buy}
      >
        <WearImg file={p.file} alt={p.name} />
        {rank && <span className="pj-rank">{rank}위</span>}
        <span className="pj-off">{off(p)}%</span>
        <button
          type="button"
          className={`pj-heart${wished ? " is-on" : ""}`}
          onClick={act.wish}
          aria-label={wished ? "찜 해제" : "찜하기"}
          aria-pressed={wished}
        >
          <Heart size={16} fill={wished ? "currentColor" : "none"} />
        </button>
        {showStock && p.stock != null && (
          <span className={`pj-stock${p.stock <= 10 ? " is-low" : ""}`}>
            {p.stock <= 10 ? "품절 임박 · " : ""}잔여 {p.stock}개
          </span>
        )}
      </div>
      <p className="pj-card-cat">{p.cat}</p>
      <h3>{p.name}</h3>
      <p className="pj-card-desc">{p.desc}</p>
      <div className="pj-card-bottom">
        <div className="pj-price">
          <strong>{won(p.price)}</strong>
          <del>{won(p.orig)}</del>
        </div>
        <button
          type="button"
          className="pj-add"
          onClick={act.add}
          aria-label={`${p.name} 장바구니 담기`}
        >
          <Plus size={16} />
        </button>
      </div>
    </article>
  );
}

function HorizontalCard({ p, wished, ...handlers }) {
  const act = useCardActions(p, handlers);
  return (
    <article className="pj-hcard">
      <div
        className="pj-hcard-img"
        role="button"
        tabIndex={0}
        aria-label={`${p.name} 바로 구매`}
        onClick={act.buy}
        onKeyDown={act.buy}
      >
        <WearImg file={p.file} alt={p.name} />
        <span className="pj-off">{off(p)}%</span>
      </div>
      <div className="pj-hcard-info">
        <p className="pj-card-cat">{p.cat}</p>
        <h3>{p.name}</h3>
        <p className="pj-card-desc">{p.desc}</p>
        <div className="pj-card-bottom">
          <div className="pj-price">
            <strong>{won(p.price)}</strong>
            <del>{won(p.orig)}</del>
          </div>
          <div className="pj-hcard-btns">
            <button
              type="button"
              className={`pj-heart-inline${wished ? " is-on" : ""}`}
              onClick={act.wish}
              aria-label={wished ? "찜 해제" : "찜하기"}
              aria-pressed={wished}
            >
              <Heart size={15} fill={wished ? "currentColor" : "none"} />
            </button>
            <button
              type="button"
              className="pj-add"
              onClick={act.add}
              aria-label={`${p.name} 장바구니 담기`}
            >
              <Plus size={16} />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

function ThemeHead({ t }) {
  return (
    <header className="pj-theme-head">
      <p className="pj-eyebrow">{t.eyebrow}</p>
      <h2>{t.title}</h2>
      <p>{t.sub}</p>
    </header>
  );
}

/* ============================================================
   메인 판매 페이지
   ============================================================ */
export default function Pajama({
  initialTheme,
  onClose,
  onAdd,
  onBuy,
  wishIds = [],
  onToggleWish,
}) {
  const [active, setActive] = useState(initialTheme || 1);
  const [coupon, setCoupon] = useState(false);
  const [scene, setScene] = useState("all");
  const jumpRef = useRef(null);
  const cd = useCountdown(EVENT_END_AT);

  const handlers = { onAdd, onBuy, onToggleWish };
  const isWished = (id) => wishIds.includes(id);

  // 배너에서 누른 테마 섹션으로 바로 이동
  useEffect(() => {
    if (!initialTheme) return;
    const t = setTimeout(() => {
      document
        .getElementById(`pj-theme-${initialTheme}`)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 120);
    return () => clearTimeout(t);
  }, [initialTheme]);

  // 스크롤 위치에 따라 퀵 점프 메뉴 활성화
  useEffect(() => {
    const els = THEMES.map((t) =>
      document.getElementById(`pj-theme-${t.no}`),
    ).filter(Boolean);
    if (!els.length || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            setActive(Number(en.target.dataset.theme));
          }
        });
      },
      { rootMargin: "-35% 0px -60% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  // 활성 칩이 모바일 가로 스크롤 안에서 보이도록
  useEffect(() => {
    const bar = jumpRef.current;
    const chip = bar?.querySelector(".is-active");
    if (bar && chip) {
      bar.scrollTo({
        left: chip.offsetLeft - bar.clientWidth / 2 + chip.clientWidth / 2,
        behavior: "smooth",
      });
    }
  }, [active]);

  const jump = (no) => {
    setActive(no);
    document
      .getElementById(`pj-theme-${no}`)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const grid = (no, opts = {}) => (
    <div className="pj-grid">
      {byTheme(no).map((p, i) => (
        <ProductCard
          key={p.id}
          p={p}
          rank={opts.rank ? i + 1 : undefined}
          showStock={opts.showStock}
          dim={opts.isDim?.(p)}
          wished={isWished(p.id)}
          {...handlers}
        />
      ))}
    </div>
  );

  const T = (no) => THEMES[no - 1];
  const pad = (n) => String(n).padStart(2, "0");

  return (
    <div className="pj-page">
      {/* ② 올인원 그랜드 히어로 배너 */}
      <section
        className={`pj-hero${ART_IMAGES.hero ? " has-bg" : ""}`}
        style={
          ART_IMAGES.hero
            ? {
                backgroundImage: `linear-gradient(rgba(15, 23, 42, 0.55), rgba(15, 23, 42, 0.65)), url("${resolveImg(ART_IMAGES.hero)}")`,
              }
            : undefined
        }
      >
        <p className="pj-hero-eyebrow">{HERO.eyebrow}</p>
        <h1>
          {HERO.title.split("\n").map((line, i) => (
            <span key={i}>{line}</span>
          ))}
        </h1>
        <ul className="pj-hero-chips">
          {HERO.chips.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      </section>

      {/* ③ 스티키 6대 테마 퀵 점프 내비게이션 */}
      <nav className="pj-jump" aria-label="테마 바로가기">
        <div className="pj-jump-inner" ref={jumpRef}>
          {THEMES.map((t) => (
            <button
              key={t.no}
              type="button"
              className={active === t.no ? "is-active" : ""}
              onClick={() => jump(t.no)}
            >
              {t.jump}
              {t.hot && <em>HOT</em>}
            </button>
          ))}
        </div>
      </nav>

      {/* ④-1 THEME 1 */}
      <section className="pj-theme" id="pj-theme-1" data-theme="1">
        <ThemeHead t={T(1)} />
        {grid(1, { rank: true })}
      </section>

      {/* ④-2 THEME 2 */}
      <section className="pj-theme" id="pj-theme-2" data-theme="2">
        <ThemeHead t={T(2)} />
        <div className="pj-t2">
          <div className="pj-story">
            {ART_IMAGES.story && (
              <img src={resolveImg(ART_IMAGES.story)} alt="" loading="lazy" />
            )}
            <div className="pj-story-text">
              <p className="pj-eyebrow">FAMILY STORY</p>
              <h3>온 가족이 맞추는 첫 번째 성탄 추억</h3>
              <p>
                엄마, 아빠, 아이, 그리고 아기까지. 같은 루돌프 무늬를 입고
                보내는 올해의 크리스마스 이브는 오래도록 남을 사진이 되어 줄
                거예요.
              </p>
              <ul>
                <li>#순면 #플란넬</li>
                <li>#패밀리 사이즈 풀라인</li>
              </ul>
            </div>
          </div>
          <div className="pj-hlist">
            {byTheme(2).map((p) => (
              <HorizontalCard
                key={p.id}
                p={p}
                wished={isWished(p.id)}
                {...handlers}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 미드 브릿지 이벤트 바 */}
      <section className="pj-bridge" aria-label="타임찬스 이벤트">
        <div className="pj-bridge-copy">
          <p className="pj-eyebrow">TIME CHANCE</p>
          <h3>산타의 시크릿 럭키 기프트 박스 &amp; 타임찬스 🎁</h3>
          <p>기간 내 구매 고객 중 추첨을 통해 시크릿 기프트 박스를 드려요.</p>
        </div>
        <div className="pj-timer" role="timer" aria-label="남은 시간">
          <Clock size={18} />
          {cd.done ? (
            <span className="pj-timer-done">이벤트가 종료되었어요</span>
          ) : (
            <>
              <div>
                <b>{cd.d}</b>
                <small>DAYS</small>
              </div>
              <div>
                <b>{pad(cd.h)}</b>
                <small>HOURS</small>
              </div>
              <div>
                <b>{pad(cd.m)}</b>
                <small>MIN</small>
              </div>
              <div>
                <b>{pad(cd.s)}</b>
                <small>SEC</small>
              </div>
            </>
          )}
        </div>
      </section>

      {/* ④-3 THEME 3 */}
      <section className="pj-theme" id="pj-theme-3" data-theme="3">
        <ThemeHead t={T(3)} />
        <div className="pj-editorial">
          {ART_IMAGES.editorial && (
            <img src={resolveImg(ART_IMAGES.editorial)} alt="" loading="lazy" />
          )}
          <div className="pj-editorial-text">
            <span className="pj-limited">100세트 한정</span>
            <h3>
              영원히 기억될 성탄의 밤,
              <br />
              로열 타탄 체크 플란넬 셋업
            </h3>
            <p>단 100세트만 준비한 한정 수량 에디션이에요.</p>
          </div>
        </div>
        {grid(3)}
      </section>

      {/* ④-4 THEME 4 */}
      <section className="pj-theme" id="pj-theme-4" data-theme="4">
        <ThemeHead t={T(4)} />
        <aside className="pj-tip">
          <p className="pj-eyebrow">HOW TO STYLE</p>
          <h3>눈꽃 자카드 니트 + 룸삭스 페어링</h3>
          <ol>
            <li>
              <b>01</b>
              <span>눈꽃 자카드 니트를 메인으로, 하의는 단색으로 맞춰요.</span>
            </li>
            <li>
              <b>02</b>
              <span>니트와 같은 톤의 룸삭스로 발끝까지 포인트를 줘요.</span>
            </li>
            <li>
              <b>03</b>
              <span>양털 룸슈즈를 신으면 거실에서도 따뜻하게 완성돼요.</span>
            </li>
          </ol>
        </aside>
        {grid(4)}
      </section>

      {/* ④-5 THEME 5 */}
      <section className="pj-theme" id="pj-theme-5" data-theme="5">
        <div className="pj-dark">
          <ThemeHead t={T(5)} />
          <div className="pj-reviews">
            {REVIEWS.map((r) => (
              <figure key={r.who}>
                <div className="pj-stars" aria-label="별점 5점">
                  ★★★★★
                </div>
                <blockquote>{r.text}</blockquote>
                <figcaption>{r.who}</figcaption>
              </figure>
            ))}
          </div>
          {grid(5)}
        </div>
      </section>

      {/* ④-6 THEME 6 */}
      <section className="pj-theme" id="pj-theme-6" data-theme="6">
        <ThemeHead t={T(6)} />
        <div className="pj-scenes" role="tablist" aria-label="착용 장면">
          {[
            ["all", "전체 보기", ""],
            ["indoor", "Indoor", "실내 휴식"],
            ["outdoor", "Outdoor", "외출"],
          ].map(([key, en, ko]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={scene === key}
              className={scene === key ? "is-on" : ""}
              onClick={() => setScene(key)}
            >
              {en}
              {ko && <small>{ko}</small>}
            </button>
          ))}
        </div>
        {grid(6, {
          showStock: true,
          isDim: (p) => scene !== "all" && p.scene !== scene,
        })}
      </section>

      {/* ⑤ 프리미엄 기프팅 경험 & 안심 보증 */}
      <section className="pj-gift" aria-label="기프팅 & 안심 보증">
        {GIFT_CARDS.map(({ icon: Icon, title, desc }) => (
          <div key={title} className="pj-gift-card">
            <span className="pj-gift-icon">
              <Icon size={24} />
            </span>
            <h3>{title}</h3>
            <p>{desc}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
