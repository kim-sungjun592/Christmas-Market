import { useCallback, useEffect, useRef, useState } from "react";

import {
  ArrowRight,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Heart,
  LogOut,
  Mail,
  Phone,
  Search,
  ShoppingCart,
  User,
  X,
} from "lucide-react";
import Shop from "./shop";
import Tree from "./Tree";
import Pajama from "./Pajama";
import ProductCheckout from "./ProductCheckout";
import ProductDetail from "./ProductDetail";
import KakaoLoginButton from "./KakaoLoginButton";
import { processPaymentReturn } from "./api/paymentReturn";
import MyPage from "./MyPage";
import * as authApi from "./api/auth";
import {
  clearUserData,
  flushUserData,
  hydrateUserData,
  saveUserData,
  setSyncEnabled,
} from "./api/userData";

// ★ 첨부하신 이미지를 public/chalet-hero.jpg 로 저장해 주세요.
const CHALET_HERO_IMG = "/hero2.png";

const PRODUCTS = [
  {
    id: 1,
    name: "크리스마스 머그컵",
    desc: "따뜻한 겨울 감성을 담은 특별한 머그컵",
    price: 14900,
    img: "/1.png",
    cat: "리빙",
  },
  {
    id: 2,
    name: "크리스마스 니트 양말 세트",
    desc: "귀여운 디자인과 포근함을 담은 겨울 양말 세트",
    price: 19900,
    img: "/2.png",
    cat: "패션",
  },
  {
    id: 3,
    name: "크리스마스 선물 상자 세트",
    desc: "마음을 전하는 크리스마스 선물 세트",
    price: 39900,
    img: "/3.png",
    cat: "선물",
  },
  {
    id: 4,
    name: "크리스마스 향초",
    desc: "은은한 향으로 포근한 연말 분위기를 더하는 향초",
    price: 24900,
    img: "/4.png",
    cat: "리빙",
  },
];

const TREES = [
  {
    id: 101,
    name: "골드 리본 미니 트리",
    desc: "고급스러운 골드 오너먼트가 돋보이는 트리",
    price: 95000,
    img: "/tree1.png",
    cat: "트리",
  },
  {
    id: 102,
    name: "레드 베리 미니 트리",
    desc: "클래식한 레드 포인트 오너먼트 트리",
    price: 108000,
    img: "/tree2.png",
    cat: "트리",
  },
  {
    id: 103,
    name: "블루 앤 실버 미니 트리",
    desc: "세련된 쿨톤의 블루 실버 미니 트리",
    price: 108000,
    img: "/tree3.png",
    cat: "트리",
  },
  {
    id: 104,
    name: "클래식 레드 빅 트리",
    desc: "풍성한 선물 상자와 화려한 대형 트리",
    price: 259000,
    img: "/tree4.png",
    cat: "트리",
  },
  {
    id: 105,
    name: "화이트 눈꽃 블루 트리",
    desc: "눈 내린 듯한 화이트와 블루의 조화",
    price: 345000,
    img: "/tree5.png",
    cat: "트리",
  },
  {
    id: 106,
    name: "럭셔리 골드 레드 대형 트리",
    desc: "웅장한 로비에 어울리는 럭셔리 트리",
    price: 6000000,
    img: "/tree6.png",
    cat: "트리",
  },
  {
    id: 107,
    name: "로열 블루 실버 대형 트리",
    desc: "우아하고 차가운 느낌의 대형 트리",
    price: 4000000,
    img: "/tree7.png",
    cat: "트리",
  },
  {
    id: 108,
    name: "스노우 웜골드 대형 트리",
    desc: "눈 덮인 풍성한 가지 위로 따뜻한 골드 조명과 다채로운 컬러 오너먼트, 빛나는 별 장식이 어우러져 포근하고 화려한 분위기를 연출하는 대형 트리",
    price: 31000000,
    img: "/tree8.png",
    cat: "트리",
  },
];

const ALL_PRODUCTS = [...PRODUCTS, ...TREES];

const won = (n) => n.toLocaleString("ko-KR") + "원";
const load = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? d;
  } catch {
    return d;
  }
};

/* ============================================================
   1. 실시간 눈 내림(Snowfall) Canvas 엔진 (슬라이드 1용)
   ============================================================ */
const SNOW_PRESETS = {
  gentle: {
    label: "살랑살랑",
    count: 85,
    speedMul: 1.0,
    wind: 0.35,
    sway: 0.55,
  },
  heavy: { label: "함박눈", count: 180, speedMul: 1.55, wind: 0.5, sway: 0.75 },
  blizzard: {
    label: "흩날림",
    count: 145,
    speedMul: 1.85,
    wind: 2.1,
    sway: 1.15,
  },
  stop: { label: "멈춤", count: 0, speedMul: 0, wind: 0, sway: 0 },
};

function HeroSnowfall({ preset = "gentle" }) {
  const canvasRef = useRef(null);
  const presetRef = useRef(preset);
  presetRef.current = preset;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let width = 0;
    let height = 0;
    let rafId = null;
    let flakes = [];

    const makeFlake = (randomY = true) => ({
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -10 - Math.random() * 40,
      r: 1.2 + Math.random() * 2.8, // 1.2px ~ 4.0px
      speed: 0.8 + Math.random() * 1.7, // 0.8 ~ 2.5
      alpha: 0.3 + Math.random() * 0.5, // 0.3 ~ 0.8
      phase: Math.random() * Math.PI * 2,
      freq: 0.008 + Math.random() * 0.014,
    });

    const syncCount = () => {
      const target = SNOW_PRESETS[presetRef.current]?.count ?? 0;
      if (flakes.length < target) {
        while (flakes.length < target) flakes.push(makeFlake(true));
      } else if (flakes.length > target) {
        flakes = flakes.slice(0, target);
      }
    };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = parent.clientWidth;
      height = parent.clientHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      syncCount();
    };

    resize();
    window.addEventListener("resize", resize);

    const tick = () => {
      const cfg = SNOW_PRESETS[presetRef.current] || SNOW_PRESETS.gentle;
      syncCount();
      ctx.clearRect(0, 0, width, height);

      if (cfg.count > 0) {
        for (let i = 0; i < flakes.length; i++) {
          const f = flakes[i];
          f.phase += f.freq;
          f.y += f.speed * cfg.speedMul;
          f.x += cfg.wind + Math.sin(f.phase) * cfg.sway;

          if (f.y > height + 8) {
            f.y = -8;
            f.x = Math.random() * width;
          }
          if (f.x > width + 8) f.x = -8;
          if (f.x < -8) f.x = width + 8;

          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 252, 245, ${f.alpha})`;
          ctx.fill();
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    tick();
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas ref={canvasRef} className="yh-snow-canvas" aria-hidden="true" />
  );
}

/* ============================================================
   2. Web Audio API 기반 장작불 ASMR 훅
   ============================================================ */
function useFireplaceAsmr() {
  const [playing, setPlaying] = useState(false);
  const ctxRef = useRef(null);
  const nodesRef = useRef([]);

  const stop = useCallback(() => {
    nodesRef.current.forEach((n) => {
      try {
        n.stop?.();
        n.disconnect?.();
      } catch {
        /* ignore */
      }
    });
    nodesRef.current = [];
    if (ctxRef.current) {
      ctxRef.current.close().catch(() => {});
      ctxRef.current = null;
    }
    setPlaying(false);
  }, []);

  const toggle = useCallback(() => {
    if (playing) {
      stop();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    ctxRef.current = ctx;

    // 1) 따뜻한 저음 벽난로 럼블
    const bufferSize = ctx.sampleRate * 3;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      // 간헐적 타닥타닥 크래클
      if (Math.random() < 0.00045) {
        data[i] += (Math.random() * 2 - 1) * 0.75;
      }
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 680;

    const gain = ctx.createGain();
    gain.gain.value = 0.28;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();

    nodesRef.current = [noise, filter, gain];
    setPlaying(true);
  }, [playing, stop]);

  useEffect(() => stop, [stop]);

  return { playing, toggle };
}

/* ============================================================
   3. 눈 내림 · 사운드 제어 바 (두 슬라이드 공통)
   ============================================================ */
function SnowControls({ snowPreset, onChangePreset, asmrOn, onToggleAsmr }) {
  return (
    <div
      className="yh-controls"
      role="group"
      aria-label="눈 내림 및 사운드 제어"
    >
      <div className="yh-preset-group">
        {Object.entries(SNOW_PRESETS).map(([key, item]) => (
          <button
            key={key}
            type="button"
            className={`yh-ctrl-btn${snowPreset === key ? " is-active" : ""}`}
            onClick={() => onChangePreset(key)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <span className="yh-ctrl-divider" aria-hidden="true" />
      <button
        type="button"
        className={`yh-asmr-btn${asmrOn ? " is-playing" : ""}`}
        onClick={onToggleAsmr}
        aria-pressed={asmrOn}
      >
        <Flame size={14} className="yh-flame-icon" />
        <span>장작불 ASMR</span>
        {asmrOn && (
          <span className="yh-eq" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        )}
      </button>
    </div>
  );
}

/* ============================================================
   4. 2-슬라이드 인터랙티브 히어로 헤더
   ============================================================ */
function HeroSlider({ onGoTree, onGoShop }) {
  const [slide, setSlide] = useState(0);
  const [snowPreset, setSnowPreset] = useState("gentle");
  const { playing: asmrOn, toggle: toggleAsmr } = useFireplaceAsmr();
  const touchStartX = useRef(null);

  const prevSlide = () => setSlide((s) => (s === 0 ? 1 : 0));
  const nextSlide = () => setSlide((s) => (s === 1 ? 0 : 1));

  const onTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 45) {
      diff > 0 ? nextSlide() : prevSlide();
    }
    touchStartX.current = null;
  };

  return (
    <header className="hero">
      <div
        className="hero-carousel"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <div
          className="hero-track"
          style={{ transform: `translateX(-${slide * 100}%)` }}
        >
          {/* ===== SLIDE 1: hero1.png 크리스마스 거실 배너 (첫 화면) ===== */}
          <div className="hero-slide legacy-slide">
            <div className="scene">
              <img src="/hero1.png" alt="크리스마스 거실" />
              <HeroSnowfall preset={snowPreset} />

              {/* 우측 상단 글래스모피즘 컨트롤 바 */}
              <SnowControls
                snowPreset={snowPreset}
                onChangePreset={setSnowPreset}
                asmrOn={asmrOn}
                onToggleAsmr={toggleAsmr}
              />

              <div className="scene-title">
                <h2 className="st-main">
                  <i>❄</i>Christmas
                  <br />
                  Market<i>❄</i>
                </h2>
                <button type="button" className="st-cta" onClick={onGoShop}>
                  SHOP THE MARKET <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </div>

          {/* ===== SLIDE 2: Yuletide Hearth 인터랙티브 샬레 히어로 ===== */}
          <div className="hero-slide yh-slide">
            <img
              className="yh-bg"
              src={CHALET_HERO_IMG}
              alt="눈 내리는 크리스마스 샬레 인테리어와 시그니처 트리"
            />
            <div className="yh-vignette" aria-hidden="true" />
            <HeroSnowfall preset={snowPreset} />

            {/* 우측 상단 글래스모피즘 컨트롤 바 */}
            <SnowControls
              snowPreset={snowPreset}
              onChangePreset={setSnowPreset}
              asmrOn={asmrOn}
              onToggleAsmr={toggleAsmr}
            />

            {/* 좌측 텍스트 & CTA */}
            <div className="yh-content">
              <div className="yh-tag">
                <span className="yh-gold-dot" aria-hidden="true" />
                <span>2024 YULETIDE COLLECTION • 한정 수량 오픈</span>
              </div>

              <h1 className="yh-headline">
                창밖으로 하얗게 흩날리는 설렘,
                <br />
                올겨울 우리 집을 밝혀줄 시그니처 트리
              </h1>

              <p className="yh-subcopy">
                포근한 모닥불과 깊은 전나무 향기 가득한 크리스마스 마켓에서
                당신의 공간을 가장 따스하게 채워줄 마스터피스 트리를 만나보세요.
              </p>

              <div className="yh-cta-group">
                <button
                  type="button"
                  className="yh-btn-primary"
                  onClick={onGoTree}
                >
                  <span>트리 상품 보러가기</span>
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 좌우 슬라이드 전환 화살표 */}
        <button
          type="button"
          className="hero-nav-arrow left"
          onClick={prevSlide}
          aria-label="이전 배너"
        >
          <ChevronLeft size={20} />
        </button>
        <button
          type="button"
          className="hero-nav-arrow right"
          onClick={nextSlide}
          aria-label="다음 배너"
        >
          <ChevronRight size={20} />
        </button>

        {/* 하단 페이지네이션 닷 */}
        <div
          className="hero-dots"
          role="tablist"
          aria-label="배너 슬라이드 선택"
        >
          {[0, 1].map((idx) => (
            <button
              key={idx}
              type="button"
              role="tab"
              aria-selected={slide === idx}
              className={`hero-dot${slide === idx ? " is-active" : ""}`}
              onClick={() => setSlide(idx)}
              aria-label={`${idx + 1}번 배너 보기`}
            />
          ))}
        </div>
      </div>
    </header>
  );
}

/* ============================================================
   기존 모달 / 로그인 / 결제 / 푸터 / 파자마 배너 컴포넌트
   ============================================================ */
function Modal({ title, onClose, children }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="x" onClick={onClose}>
          ✕
        </button>
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  );
}

// 카카오 로그인에서 돌아왔을 때 로그인 창에 보여줄 안내
const KAKAO_ERRORS = {
  cancelled: "카카오 로그인이 취소됐어요.",
  not_configured:
    "카카오 로그인이 아직 설정되지 않았어요. 백엔드의 카카오 키 설정을 확인해주세요.",
  state: "로그인 요청이 만료됐어요. 다시 시도해주세요.",
  failed: "카카오 로그인에 실패했어요. 잠시 후 다시 시도해주세요.",
};

function Auth({ onClose, onLogin, onKakao, notice }) {
  const [mode, setMode] = useState("login");
  const [f, setF] = useState({ name: "", email: "", pw: "" });
  const [err, setErr] = useState(notice || "");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setErr("");
    const email = f.email.trim().toLowerCase();
    if (!/\S+@\S+\.\S+/.test(email))
      return setErr("이메일 형식을 확인해주세요.");
    if (f.pw.length < 6) return setErr("비밀번호는 6자 이상이어야 해요.");
    if (mode === "signup" && !f.name.trim())
      return setErr("이름을 입력해주세요.");
    setBusy(true);
    try {
      // 비밀번호는 서버(Spring Boot)에서 BCrypt 해시로 저장됨
      const u =
        mode === "signup"
          ? await authApi.signup({
              name: f.name.trim(),
              email,
              password: f.pw,
            })
          : await authApi.login({ email, password: f.pw });
      await onLogin(u);
    } catch (e2) {
      setErr(e2.message);
      setBusy(false);
    }
  };
  return (
    <Modal title={mode === "login" ? "로그인" : "회원가입"} onClose={onClose}>
      <KakaoLoginButton
        label={
          mode === "login" ? "카카오로 시작하기" : "카카오로 3초 만에 가입하기"
        }
        onClick={onKakao}
      />
      <p className="kakao-or">
        <span>또는 이메일로 {mode === "login" ? "로그인" : "가입"}</span>
      </p>
      <form onSubmit={submit}>
        {mode === "signup" && (
          <label className="field">
            이름
            <input value={f.name} onChange={set("name")} />
          </label>
        )}
        <label className="field">
          이메일
          <input type="email" value={f.email} onChange={set("email")} />
        </label>
        <label className="field">
          비밀번호
          <input type="password" value={f.pw} onChange={set("pw")} />
        </label>
        {err && <p className="err">{err}</p>}
        <button className="btn full" disabled={busy}>
          {busy ? "처리 중…" : mode === "login" ? "로그인" : "가입하기"}
        </button>
      </form>
      <button
        className="link"
        onClick={() => {
          setMode(mode === "login" ? "signup" : "login");
          setErr("");
        }}
      >
        {mode === "login" ? "처음이신가요? 회원가입" : "이미 계정이 있어요"}
      </button>
    </Modal>
  );
}

function Footer({ onGoPage, onOpenView, user, wishCount, cartCount }) {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goSection = (sectionId) => {
    onGoPage("main");
    setTimeout(() => {
      document
        .getElementById(sectionId)
        ?.scrollIntoView({ behavior: "smooth" });
    }, 60);
  };

  return (
    <footer className="site-footer" role="contentinfo">
      <div className="sf-inner">
        <div className="sf-top">
          <div className="sf-brand">
            <p className="sf-eyebrow">WINTER CURATION · 2026</p>
            <h2 className="sf-logo">christmas-market</h2>
            <p className="sf-desc">
              작은 테이블 트리부터 거실을 채우는 대형 트리, 마음을 전하는 연말
              선물까지 따뜻한 겨울을 준비하는 크리스마스 셀렉트 숍입니다.
            </p>
            <p className="sf-notice">
              대형 트리 제작 및 매장·공간 연출 문의는 고객센터로 연락해 주세요.
            </p>
          </div>

          <div className="sf-col">
            <h3>SHOP</h3>
            <ul>
              <li>
                <button type="button" onClick={() => onGoPage("main")}>
                  홈으로
                </button>
              </li>
              <li>
                <button type="button" onClick={() => goSection("shop")}>
                  베스트 선물 (리빙 · 패션 · 선물)
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onGoPage("tree")}>
                  트리 컬렉션 (미니 · 대형)
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onGoPage("shop")}>
                  전체 상품 둘러보기
                </button>
              </li>
            </ul>
          </div>

          <div className="sf-col">
            <h3>MY MARKET</h3>
            <ul>
              <li>
                <button type="button" onClick={() => onOpenView("wish")}>
                  찜한 상품 {wishCount > 0 ? `(${wishCount})` : ""}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onOpenView("cart")}>
                  장바구니 {cartCount > 0 ? `(${cartCount})` : ""}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() =>
                    user ? onGoPage("mypage") : onOpenView("auth")
                  }
                >
                  {user ? `${user.name}님 계정` : "로그인 / 회원가입"}
                </button>
              </li>
            </ul>
          </div>

          <div className="sf-col sf-cs">
            <h3>CUSTOMER CARE</h3>
            <a className="sf-tel" href="tel:02-1234-5678">
              <Phone size={15} />
              <span>02-1234-5678</span>
            </a>
            <p className="sf-meta">
              <Clock size={13} />
              <span>평일 10:00 – 17:00 (점심 12:30 – 13:30 · 주말 휴무)</span>
            </p>
            <p className="sf-meta">
              <Mail size={13} />
              <span>rlatjdwns@icloud.com</span>
            </p>
          </div>
        </div>

        <div className="sf-bottom">
          <div className="sf-legal">
            <p className="sf-address">
              <span>상호명: 크리스마스마켓</span>
              <span>대표자: 김성준</span>
              <span>사업자등록번호: 123-45-67890</span>
              <span>통신판매업신고: 제 2026-서울강남-0000호</span>
              <br />
              <span>주소: 서울특별시 강남구 테헤란로 123, 윈터빌딩 4층</span>
              <span>개인정보관리책임자: 김성준</span>
            </p>
            <p className="sf-copy">© 2026 christmas-market · Merry Christmas</p>
          </div>

          <button
            type="button"
            className="sf-topbtn"
            onClick={scrollToTop}
            aria-label="맨 위로 이동"
          >
            <span>TOP</span>
            <ArrowUp size={14} />
          </button>
        </div>
      </div>
    </footer>
  );
}

const BANNERS = [
  {
    no: 1,
    img: "/pajama1.png",
    title: "크리스마스 파자마 & 홀리데이 슬립웨어",
    desc: "온 가족의 따뜻하고 포근한 밤을 위한 프리미엄 홈웨어 컬렉션",
    tags: ["타탄체크", "극세사플리스", "기프트패키지"],
  },
  {
    no: 2,
    img: "/pajama2.png",
    title: "패밀리 & 키즈 루돌프 파자마",
    desc: "온 가족이 함께 입는 부드러운 순면 홀리데이 파자마",
    tags: ["커플시밀러", "기프트패키지"],
  },
  {
    no: 3,
    img: "/pajama3.png",
    title: "커플 시밀러룩 타탄 체크",
    desc: "클래식 레드 & 그린 타탄 플란넬 셋업",
    tags: ["타탄체크", "커플시밀러"],
  },
  {
    no: 4,
    img: "/pajama4.png",
    title: "노르딕 자카드 니트 & 수면웨어",
    desc: "포근한 겨울빛을 완성하는 홀리데이 니트 파자마",
    tags: ["기프트패키지"],
  },
  {
    no: 5,
    img: "/pajama5.png",
    title: "프리미엄 극세사 홈웨어 & 로브",
    desc: "구름처럼 포근한 극세사 파자마 셋업 컬렉션",
    tags: ["극세사플리스"],
  },
  {
    no: 6,
    img: "/pajama6.png",
    title: "포레스트 그린 플리스 셋업",
    desc: "한정판 홀리데이 에디션 입고",
    highlight: true,
    tags: ["극세사플리스", "커플시밀러"],
  },
];

const HEADER = {
  eyebrow: "WARMEST SEASON GREETINGS",
  title: "2026 HOLIDAY PAJAMA & LOUNGEWEAR",
  sub: "포근한 연말을 완성하는 크리스마스 한정 파자마 컬렉션. 사랑하는 이들과 함께 입는 따뜻한 설렘을 만나보세요.",
};
const FILTERS = [
  "전체보기",
  "타탄체크",
  "극세사플리스",
  "커플시밀러",
  "기프트패키지",
];
const NOTICE = {
  badge: "SPECIAL GIFT",
  text: "5만원 이상 무료 배송 및 크리스마스 전용 쇼핑백 & 선물 카드 증정 이벤트 진행 중",
};

function BannerImg({ src, alt }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div className="hb-ph">
        <span>여기에 이미지를 넣어주세요</span>
        <code>public{src}</code>
      </div>
    );
  }
  return (
    <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} />
  );
}

function HolidayBanner({ onSelect }) {
  const [filter, setFilter] = useState("전체보기");

  const card = (b, cls) => {
    const dim = filter !== "전체보기" && !b.tags.includes(filter);
    return (
      <div
        key={b.no}
        className={`hb-card ${cls}${dim ? " is-dim" : ""}`}
        role="button"
        tabIndex={0}
        aria-label={`${b.title} 판매 페이지로 이동`}
        onClick={() => onSelect?.(b.no)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelect?.(b.no);
          }
        }}
      >
        <BannerImg src={b.img} alt={b.title} />
        <span className="hb-shade" aria-hidden="true" />
        <span className="hb-text">
          <strong>
            NO{b.no}. {b.title}
          </strong>
          <small className={b.highlight ? "is-hl" : ""}>{b.desc}</small>
        </span>
      </div>
    );
  };

  const [b1, b2, b3, b4, b5, b6] = BANNERS;

  return (
    <section className="hb" id="pajama">
      <header className="hb-head">
        <p className="hb-eyebrow">{HEADER.eyebrow}</p>
        <h2>{HEADER.title}</h2>
        <p className="hb-sub">{HEADER.sub}</p>

        <div className="hb-filters" role="tablist" aria-label="파자마 필터">
          {FILTERS.map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={filter === t}
              className={filter === t ? "is-on" : ""}
              onClick={() => setFilter(t)}
            >
              {t === "전체보기" ? t : `#${t}`}
            </button>
          ))}
        </div>
      </header>

      {card(b1, "hb-wide")}

      <div className="hb-grid">
        {card(b2, "hb-tall")}
        <div className="hb-col hb-col-mid">
          {card(b3, "")}
          {card(b4, "")}
        </div>
        <div className="hb-col hb-col-right">
          {card(b5, "hb-r1")}
          {card(b6, "hb-r2")}
        </div>
      </div>

      <div className="hb-notice" id="event-notice">
        <span className="hb-badge">{NOTICE.badge}</span>
        <p>{NOTICE.text}</p>
      </div>
    </section>
  );
}

/* ============================================================
   메인 App 컴포넌트
   ============================================================ */
export default function App() {
  const [cart, setCart] = useState(() => load("cm_cart", []));
  const [user, setUser] = useState(() => load("cm_user", null));
  const [page, setPage] = useState("main");
  const [pajamaTheme, setPajamaTheme] = useState(null); // 배너에서 누른 테마 번호(1~6)
  const [view, setView] = useState(null);
  const [detailItem, setDetailItem] = useState(null); // 상세 페이지에 보여줄 상품
  const [checkout, setCheckout] = useState(null); // { key, items, fromCart }
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const returnPageRef = useRef("main"); // 상세/결제를 시작한 목록 페이지
  const checkoutBackRef = useRef("main"); // 결제 페이지에서 '뒤로' 갈 곳
  const pendingCartRef = useRef(false); // 로그인 후 장바구니 결제로 이어가기
  const [wish, setWish] = useState(() =>
    load("cm_wish", []).filter((w) => w && typeof w === "object"),
  );

  const treeScrollRef = useRef(null);

  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const showToast = useCallback((msg, target = "cart") => {
    clearTimeout(toastTimer.current);
    setToast({ msg, key: Date.now(), target });
    toastTimer.current = setTimeout(() => setToast(null), 2000);
  }, []);
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const closeShop = useCallback(() => setPage("main"), []);
  const closeTree = useCallback(() => setPage("main"), []);
  // 2026 HOLIDAY PAJAMA 배너(6개 중 아무거나) 클릭 → 파자마 판매 페이지로 이동
  const goPajama = useCallback((themeNo) => {
    setPajamaTheme(themeNo ?? null);
    setPage("pajama");
  }, []);
  const closeCheckout = useCallback(
    () => setPage(checkoutBackRef.current || "main"),
    [],
  );
  const continueShopping = useCallback(
    () => setPage(returnPageRef.current || "main"),
    [],
  );
  const closeDetail = useCallback(
    () => setPage(returnPageRef.current || "main"),
    [],
  );

  useEffect(() => {
    window.scrollTo(0, 0);
    if (page !== "pajama") setPajamaTheme(null);
  }, [page]);

  useEffect(() => saveUserData("cm_wish", wish), [wish]);
  const toggleWish = (id, info) => {
    const exists = wish.some((x) => x.id === id);
    setWish((w) =>
      exists ? w.filter((x) => x.id !== id) : [...w, { id, ...info }],
    );
    showToast(
      exists
        ? `${info.name}을(를) 찜에서 뺐어요`
        : `${info.name}을(를) 찜했어요`,
      "wish",
    );
  };

  useEffect(() => saveUserData("cm_cart", cart), [cart]);
  useEffect(
    () => localStorage.setItem("cm_user", JSON.stringify(user)),
    [user],
  );
  // 새로고침/재접속 시 서버 세션으로 로그인 상태를 확인 (만료됐으면 로그아웃 처리)
  const [authNotice, setAuthNotice] = useState("");
  const [payNotice, setPayNotice] = useState(null); // 결제 결과 안내 { title, message }
  const [payChecking, setPayChecking] = useState(false);

  // 토스페이먼츠/카카오페이 결제창에서 /payment/... 로 돌아왔을 때: 서버 승인 → 주문 완료 화면
  const handlePaymentReturn = async () => {
    if (!window.location.pathname.startsWith("/payment/")) return;
    setPayChecking(true);
    const result = await processPaymentReturn(window.location);
    window.history.replaceState(null, "", "/");
    setPayChecking(false);
    if (!result) return;
    if (result.status === "paid") {
      if (result.order) {
        const p = result.pending || {};
        handlePaid(result.order, {
          fromCart: p.fromCart,
          items: p.items || [],
        });
        checkoutBackRef.current = "main";
        returnPageRef.current = "main";
        setCheckout({
          key: Date.now(),
          items: p.items || [],
          fromCart: !!p.fromCart,
          doneOrder: result.order,
        });
        setPage("checkout");
      } else {
        setPayNotice({
          title: "결제 완료",
          message:
            "결제가 정상적으로 승인됐어요. 주문 정보는 마이페이지 주문 내역에서 확인해주세요.",
        });
      }
    } else {
      setPayNotice({ title: "결제 안내", message: result.message });
    }
  };
  useEffect(() => {
    localStorage.removeItem("cm_users"); // 예전 방식(평문 비밀번호) 계정 목록 삭제

    // 카카오 로그인에서 돌아온 경우 (?kakao=success | ?kakao=error&reason=...)
    const params = new URLSearchParams(window.location.search);
    const kakao = params.get("kakao");
    if (kakao) {
      window.history.replaceState(
        {},
        "",
        window.location.pathname + window.location.hash,
      );
      if (kakao === "error") {
        sessionStorage.removeItem("cm_after_kakao");
        setAuthNotice(
          KAKAO_ERRORS[params.get("reason")] || KAKAO_ERRORS.failed,
        );
        setView("auth");
      }
    }

    const hadUser = !!load("cm_user", null);
    authApi
      .me()
      .then(async (u) => {
        await startSession(u);
        // 장바구니 결제하려다 카카오 로그인한 경우 → 결제 페이지로 이어가기
        if (
          kakao === "success" &&
          sessionStorage.getItem("cm_after_kakao") === "cart"
        ) {
          sessionStorage.removeItem("cm_after_kakao");
          setCartCheckoutReq((n) => n + 1);
        }
        await handlePaymentReturn(); // 결제창에서 돌아온 경우 승인 처리
      })
      .catch((e) => {
        // 로그인했던 브라우저인데 세션이 만료됐으면 게스트 상태로. 서버가 꺼져 있을 땐 그대로 유지
        if (e.status === 401 && hadUser) resetToGuest();
        if (window.location.pathname.startsWith("/payment/")) {
          window.history.replaceState(null, "", "/");
          setPayNotice({
            title: "결제 안내",
            message:
              "로그인 정보를 확인하지 못했어요. 로그인한 뒤 마이페이지 주문 내역에서 결제 결과를 확인해주세요.",
          });
        }
      });
  }, []);
  // 로그인 후 장바구니 결제로 이어가기 (불러온 장바구니가 반영된 다음에 실행)
  const [cartCheckoutReq, setCartCheckoutReq] = useState(0);
  useEffect(() => {
    if (cartCheckoutReq) startCartCheckout();
  }, [cartCheckoutReq]);

  const items = cart
    .map((c) => ({
      ...ALL_PRODUCTS.find((p) => p.id === (c.pid ?? c.id)),
      ...(c.info || {}),
      id: c.id,
      qty: c.qty,
    }))
    .filter((i) => i.name);
  const total = items.reduce((s, i) => s + i.price * i.qty, 0);
  const count = cart.reduce((s, c) => s + c.qty, 0);

  const add = (id, info, qty = 1) => {
    const base = ALL_PRODUCTS.find((x) => x.id === id);
    const changed =
      info && (!base || info.name !== base.name || info.price !== base.price);
    const key = changed ? `shop-${id}` : id;
    const line = changed ? { id: key, pid: id, info, qty } : { id: key, qty };
    setCart((c) =>
      c.some((x) => x.id === key)
        ? c.map((x) => (x.id === key ? { ...x, qty: x.qty + qty } : x))
        : [...c, line],
    );
    const name = changed ? info.name : base?.name;
    showToast(name ? `${name}을(를) 담았어요` : "장바구니에 담았어요");
  };
  const chg = (id, d) =>
    setCart((c) =>
      c
        .map((x) => (x.id === id ? { ...x, qty: x.qty + d } : x))
        .filter((x) => x.qty > 0),
    );
  /* ── 결제 페이지(ProductCheckout) 열기 ── */
  const openCheckout = (list, fromCart) => {
    if (!list.length) return;
    setCheckout({ key: Date.now(), items: list, fromCart });
    setView(null);
    setPage("checkout");
  };

  // 장바구니 전체 결제 → ProductCheckout
  const startCartCheckout = () => {
    if (!items.length) return;
    if (page !== "checkout") {
      if (page !== "detail") returnPageRef.current = page;
      checkoutBackRef.current = page;
    }
    openCheckout(
      items.map((i) => ({ ...i })),
      true,
    );
  };
  const goCheckout = () => {
    if (!items.length) return;
    if (!user) {
      pendingCartRef.current = true; // 로그인하면 바로 결제 페이지로
      setView("auth");
      return;
    }
    startCartCheckout();
  };

  // 상품 상세 페이지의 '바로 결제하기' → ProductCheckout
  const buyFromDetail = (item, qty = 1) => {
    checkoutBackRef.current = "detail";
    openCheckout([{ ...item, qty }], false);
  };

  // 상품 클릭 → 결제가 아니라 '상품 상세 페이지'로 이동
  const openDetail = (id, info = {}) => {
    const base = ALL_PRODUCTS.find((x) => x.id === id);
    const item = {
      id,
      name: info.name ?? base?.name,
      price: info.price ?? base?.price,
      img: info.img ?? base?.img,
      cat: info.cat ?? base?.cat,
      desc: info.desc ?? base?.desc,
    };
    if (!item.name || typeof item.price !== "number") return;
    if (page !== "detail" && page !== "checkout") returnPageRef.current = page;
    // 마이페이지 '최근 본 상품'에 기록 (최대 20개)
    const prev = load("cm_recent", []);
    saveUserData(
      "cm_recent",
      [
        { ...item },
        ...(Array.isArray(prev) ? prev : []).filter((r) => r.id !== item.id),
      ].slice(0, 20),
    );
    setDetailItem(item);
    setView(null);
    setPage("detail");
  };

  // 결제 완료 시 주문 저장 + (장바구니 결제였다면) 결제한 상품만 장바구니에서 제거
  const handlePaid = (o, ctx = checkout) => {
    saveUserData("cm_orders", [...load("cm_orders", []), o]); // 서버에도 저장
    if (ctx?.fromCart) {
      const paid = new Set((ctx.items || []).map((i) => i.id));
      setCart((c) => c.filter((x) => !paid.has(x.id)));
    }
  };

  const wishIds = wish.map((w) => w.id);

  // 로그인: 서버에 저장된 내 찜/장바구니/주문 등을 불러와서 화면에 반영
  const startSession = async (u) => {
    setSyncEnabled(true);
    try {
      await hydrateUserData(u.id);
    } catch {
      /* 서버 오류여도 로그인 자체는 유지 */
    }
    setWish(load("cm_wish", []));
    setCart(load("cm_cart", []));
    setUser(u);
  };
  // 로그아웃/세션 만료: 이 브라우저의 내 데이터는 지움 (서버에는 그대로 남아 있음)
  const resetToGuest = () => {
    setSyncEnabled(false);
    clearUserData();
    setWish([]);
    setCart([]);
    setUser(null);
  };
  const logout = async () => {
    await flushUserData(); // 마지막 변경까지 서버에 저장한 뒤
    authApi.logout().catch(() => {}); // 서버 세션 종료
    resetToGuest();
    if (page === "mypage") setPage("main");
  };

  const goHome = () => {
    setPage("main");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const scrollToSection = (id) => {
    setPage("main");
    setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    }, 60);
  };

  const scrollTrees = (direction) => {
    if (treeScrollRef.current) {
      const { scrollLeft, clientWidth } = treeScrollRef.current;
      const scrollAmount = clientWidth * 0.7;
      treeScrollRef.current.scrollTo({
        left:
          scrollLeft + (direction === "left" ? -scrollAmount : scrollAmount),
        behavior: "smooth",
      });
    }
  };

  const searchResults = searchQuery.trim()
    ? ALL_PRODUCTS.filter(
        (p) =>
          p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.desc.toLowerCase().includes(searchQuery.toLowerCase()),
      )
    : [];

  return (
    <>
      {/* ===== 상단 GNB 내비게이션 바 ===== */}
      <nav className="nav">
        <button type="button" className="gnb-brand" onClick={goHome}>
          <span className="gnb-brand-main">
            <strong>CHRISTMAS MARKET</strong>
            <small>CHRISTMAS MARKET</small>
          </span>
        </button>

        <div className="gnb-tabs" role="navigation" aria-label="메인 메뉴">
          <button
            type="button"
            className={`gnb-tab${page === "main" ? " is-active" : ""}`}
            onClick={goHome}
          >
            마켓 홈
          </button>
          <button
            type="button"
            className={`gnb-tab${page === "tree" ? " is-active" : ""}`}
            onClick={() => setPage("tree")}
          >
            트리 컬렉션
          </button>
          <button
            type="button"
            className={`gnb-tab${page === "pajama" ? " is-active" : ""}`}
            onClick={() => scrollToSection("pajama")}
          >
            홀리데이 홈파티
          </button>
          <button
            type="button"
            className={`gnb-tab${page === "shop" ? " is-active" : ""}`}
            onClick={() => setPage("shop")}
          >
            키즈 GIFT
          </button>
        </div>

        <div className="nav-r">
          <button
            type="button"
            className={`icon-btn${searchOpen ? " is-on" : ""}`}
            onClick={() => setSearchOpen((o) => !o)}
            aria-label="검색"
            title="검색"
          >
            {searchOpen ? <X size={19} /> : <Search size={19} />}
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={() => setView("wish")}
            aria-label="찜한 상품"
            title="찜한 상품"
          >
            <Heart size={19} />
            {wish.length > 0 && (
              <span className="icon-badge">{wish.length}</span>
            )}
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={() => setView("cart")}
            aria-label="장바구니"
            title="장바구니"
          >
            <ShoppingCart size={19} />
            {count > 0 && <span className="icon-badge">{count}</span>}
          </button>

          <button
            type="button"
            className="gnb-avatar"
            onClick={() => (user ? setPage("mypage") : setView("auth"))}
            aria-label={user ? `${user.name}님 마이페이지` : "로그인"}
            title={user ? `${user.name}님 마이페이지` : "로그인"}
          >
            {user ? user.name.slice(0, 1) : <User size={17} />}
          </button>

          {user && (
            <button
              type="button"
              className="icon-btn"
              onClick={logout}
              aria-label="로그아웃"
              title="로그아웃"
            >
              <LogOut size={18} />
            </button>
          )}
        </div>
      </nav>

      {/* 검색 드롭다운 바 */}
      {searchOpen && (
        <div className="gnb-search-bar">
          <div className="gnb-search-inner">
            <Search size={16} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="트리, 머그컵, 향초, 크리스마스 선물을 검색해 보세요..."
              autoFocus
            />
            {searchQuery && (
              <button
                type="button"
                className="gnb-search-clear"
                onClick={() => setSearchQuery("")}
              >
                지우기
              </button>
            )}
          </div>
          {searchQuery.trim() && (
            <div className="gnb-search-results">
              {searchResults.length === 0 ? (
                <p className="gnb-search-empty">일치하는 상품이 없습니다.</p>
              ) : (
                searchResults.slice(0, 5).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="gnb-search-item"
                    onClick={() => {
                      setSearchOpen(false);
                      setSearchQuery("");
                      openDetail(item.id);
                    }}
                  >
                    <img src={item.img} alt={item.name} />
                    <div>
                      <strong>{item.name}</strong>
                      <span>{won(item.price)}</span>
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {page === "shop" ? (
        <Shop
          products={ALL_PRODUCTS}
          onAdd={add}
          onClose={closeShop}
          onBuy={openDetail}
          wishIds={wishIds}
          onToggleWish={toggleWish}
        />
      ) : page === "tree" ? (
        <Tree
          products={TREES}
          onAdd={add}
          onClose={closeTree}
          onBuy={openDetail}
          wishIds={wishIds}
          onToggleWish={toggleWish}
        />
      ) : page === "pajama" ? (
        <Pajama
          initialTheme={pajamaTheme}
          onAdd={add}
          onClose={() => scrollToSection("pajama")}
          onBuy={openDetail}
          wishIds={wishIds}
          onToggleWish={toggleWish}
        />
      ) : page === "detail" && detailItem ? (
        <ProductDetail
          item={detailItem}
          products={ALL_PRODUCTS}
          wished={wishIds.includes(detailItem.id)}
          onBack={closeDetail}
          onAddCart={add}
          onBuyNow={buyFromDetail}
          onToggleWish={toggleWish}
          onSelectRelated={(id) => openDetail(id)}
        />
      ) : page === "checkout" && checkout ? (
        <ProductCheckout
          key={checkout.key}
          items={checkout.items}
          fromCart={checkout.fromCart}
          doneOrder={checkout.doneOrder}
          user={user}
          onClose={closeCheckout}
          onRequireLogin={() => setView("auth")}
          onPaid={handlePaid}
          onContinue={continueShopping}
          onHome={goHome}
        />
      ) : page === "mypage" ? (
        <MyPage
          user={user}
          wishCount={wish.length}
          cartCount={count}
          onUpdateUser={setUser}
          onLogout={logout}
          onOpenView={setView}
          onClose={goHome}
        />
      ) : (
        <>
          <HeroSlider
            onGoTree={() => setPage("tree")}
            onGoShop={() => setPage("shop")}
          />

          <main className="wrap" id="shop">
            <h2 className="section-title">BEST PRESENT</h2>
            <div className="grid">
              {PRODUCTS.map((p) => (
                <div className="product" key={p.id}>
                  <figure className="pick">
                    <img
                      src={p.img}
                      alt={p.name}
                      loading="lazy"
                      className="co-clickable"
                      tabIndex={0}
                      onClick={() => openDetail(p.id)}
                      onKeyDown={(e) => e.key === "Enter" && openDetail(p.id)}
                    />
                    <button
                      type="button"
                      className={
                        "wish-btn" +
                        (wishIds.includes(p.id) ? " is-active" : "")
                      }
                      onClick={() =>
                        toggleWish(p.id, {
                          name: p.name,
                          price: p.price,
                          img: p.img,
                        })
                      }
                      aria-label="찜하기"
                      aria-pressed={wishIds.includes(p.id)}
                    >
                      <Heart
                        size={18}
                        fill={wishIds.includes(p.id) ? "currentColor" : "none"}
                      />
                    </button>
                  </figure>
                  <h3 className="p-name">{p.name}</h3>
                  <p className="p-desc">{p.desc}</p>
                  <div className="p-row">
                    <span className="p-price">{won(p.price)}</span>
                    <button
                      type="button"
                      className="btn sm"
                      onClick={() => add(p.id)}
                    >
                      담기
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <section className="tree-section" id="trees">
              <h2 className="section-title">CHRISTMAS TREES</h2>

              <div className="tree-hero">
                <img
                  src="/apptree.png"
                  alt="크리스마스 트리 사이즈 가이드"
                  loading="lazy"
                />
              </div>

              <div className="tree-split">
                <div className="tree-panel">
                  <h3 className="panel-title">이번 크리스마스 트리 컬렉션</h3>
                  <p className="panel-sub">
                    우리 집 거실을 따뜻하게 밝혀줄 트리를 만나보세요.
                  </p>

                  <div className="tree-banner">
                    <button
                      type="button"
                      className="tree-arrow left"
                      onClick={() => scrollTrees("left")}
                      aria-label="이전 트리"
                    >
                      <ChevronLeft size={18} />
                    </button>

                    <div ref={treeScrollRef} className="tree-track">
                      {TREES.map((t) => (
                        <div className="product tree-item" key={t.id}>
                          <figure className="pick">
                            <img
                              src={t.img}
                              alt={t.name}
                              loading="lazy"
                              className="co-clickable"
                              tabIndex={0}
                              onClick={() => openDetail(t.id)}
                              onKeyDown={(e) =>
                                e.key === "Enter" && openDetail(t.id)
                              }
                            />
                          </figure>
                          <h3 className="p-name">{t.name}</h3>
                          <p className="p-desc">{t.desc}</p>
                          <div className="p-row">
                            <span className="p-price">{won(t.price)}</span>
                          </div>
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      className="tree-arrow right"
                      onClick={() => scrollTrees("right")}
                      aria-label="다음 트리"
                    >
                      <ChevronRight size={18} />
                    </button>
                  </div>
                </div>

                <div className="tree-promo">
                  <img className="promo-img" src="/tree4.png" alt="" />
                  <div className="promo-text">
                    <h3>나만의 크리스마스 트리 만들기</h3>
                    <p>
                      작은 장식 하나부터 완성된 트리까지, 올해의 겨울을
                      꾸며보세요.
                    </p>
                    <button
                      type="button"
                      className="promo-btn"
                      onClick={() => setPage("tree")}
                    >
                      트리 상품 둘러보기
                    </button>
                  </div>
                </div>
              </div>
            </section>

            <HolidayBanner onSelect={goPajama} />
          </main>
        </>
      )}

      <Footer
        onGoPage={setPage}
        onOpenView={setView}
        user={user}
        wishCount={wish.length}
        cartCount={count}
      />

      {toast && (
        <div className="cart-toast" key={toast.key} role="status">
          <span className="cart-toast-icon">✓</span>
          <span>{toast.msg}</span>
          <button
            type="button"
            onClick={() => {
              setToast(null);
              setView(toast.target || "cart");
            }}
          >
            보기
          </button>
        </div>
      )}

      {payChecking && (
        <Modal title="결제를 확인하고 있어요" onClose={() => {}}>
          <p style={{ margin: "8px 0 0", color: "#6c685f" }}>
            잠시만 기다려주세요…
          </p>
        </Modal>
      )}
      {payNotice && (
        <Modal title={payNotice.title} onClose={() => setPayNotice(null)}>
          <p style={{ margin: "8px 0 18px", lineHeight: 1.6 }}>
            {payNotice.message}
          </p>
          <button className="btn full" onClick={() => setPayNotice(null)}>
            확인
          </button>
        </Modal>
      )}
      {view === "auth" && (
        <Auth
          notice={authNotice}
          onKakao={() => {
            // 카카오 화면으로 나갔다 오면 화면이 새로 로드되므로, 장바구니 결제 의도를 기억해둠
            if (pendingCartRef.current)
              sessionStorage.setItem("cm_after_kakao", "cart");
          }}
          onClose={() => {
            pendingCartRef.current = false;
            setAuthNotice("");
            setView(null);
          }}
          onLogin={async (u) => {
            setAuthNotice("");
            await startSession(u);
            if (pendingCartRef.current) {
              pendingCartRef.current = false;
              setCartCheckoutReq((n) => n + 1);
            } else {
              setView(null);
            }
          }}
        />
      )}
      {view === "cart" && (
        <>
          <div className="overlay" onClick={() => setView(null)} />
          <aside className="drawer">
            <h2 className="drawer-title">
              <ShoppingCart size={22} /> 장바구니
            </h2>
            <div className="list">
              {!items.length && (
                <p className="empty-note">장바구니가 비어 있어요.</p>
              )}
              {items.map((i) => (
                <div className="item" key={i.id}>
                  <img className="thumb" src={i.img} alt={i.name} />
                  <div className="info">
                    <b>{i.name}</b>
                    <br />
                    {won(i.price)}
                  </div>
                  <div className="qty">
                    <button onClick={() => chg(i.id, -1)}>−</button>
                    {i.qty}
                    <button onClick={() => chg(i.id, 1)}>+</button>
                  </div>
                </div>
              ))}
            </div>
            <div className="total">
              <span>합계</span>
              <span className="price">{won(total)}</span>
            </div>
            <button
              className="btn full"
              disabled={!items.length}
              onClick={goCheckout}
            >
              {user ? "결제하기" : "로그인하고 결제하기"}
            </button>
            <button className="link" onClick={() => setView(null)}>
              쇼핑 계속하기
            </button>
          </aside>
        </>
      )}
      {view === "wish" && (
        <>
          <div className="overlay" onClick={() => setView(null)} />
          <aside className="drawer">
            <h2 className="drawer-title">
              <Heart size={22} /> 찜한 상품
            </h2>
            <div className="list">
              {!wish.length && (
                <p className="wish-empty">
                  찜한 상품이 없어요.
                  <br />
                  Shop에서 ♡를 눌러 담아보세요.
                </p>
              )}
              {wish.map((w) => (
                <div className="item" key={w.id}>
                  <img className="thumb" src={w.img} alt={w.name} />
                  <div className="info">
                    <b>{w.name}</b>
                    <br />
                    {won(w.price)}
                  </div>
                  <div className="wish-actions">
                    <button
                      type="button"
                      className="btn sm"
                      onClick={() =>
                        add(w.id, { name: w.name, price: w.price, img: w.img })
                      }
                    >
                      담기
                    </button>
                    <button
                      type="button"
                      className="wish-remove"
                      onClick={() => toggleWish(w.id, w)}
                    >
                      삭제
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <button className="link" onClick={() => setView(null)}>
              닫기
            </button>
          </aside>
        </>
      )}
    </>
  );
}
