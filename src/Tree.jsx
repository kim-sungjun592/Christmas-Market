import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Heart,
  ImagePlus,
  Plus,
  Sparkles,
} from "lucide-react";
import "./Tree.css";

const priceLabel = (price) => `₩${price.toLocaleString("ko-KR")}`;

// ✏️ 구성품 배너 배경 이미지 경로 (public/img/tree/baner.png)
const PARTS_BANNER_IMG = "/img/tree/baner.png";

// ✏️ 상단 슬라이더 정보 (public 폴더 기준 이미지 경로)
const HERO_SLIDES = [
  {
    id: 1,
    img: "/tree4.png",
    theme: "white",
    badgePrimary: "★ 2024 HOLIDAY SPECIAL",
    badgeSecondary: "주문제작 전문",
    eyebrow: "대형트리 제작 이제 직접 확인하고 준비하세요",
    title: "크리스마스 쇼핑몰\n대형트리제작 부터 작은소품까지",
    desc: "백화점·호텔 로비의 웅장한 감동을 우리 공간에. 1.8m부터 5m 이상의 커스텀 초대형 트리 시공 솔루션.",
    cta: "바로가기",
    filterSize: "전체",
  },
  {
    id: 2,
    img: "/tree6.png",
    theme: "white",
    badgePrimary: "★ CUSTOM INSTALLATION",

    eyebrow: "대형조형물 이제 직접 확인하고 준비하세요",
    title: "크리스마스 쇼핑몰\n크리스마스 대형조형물 제작",
    desc: "매장 외관과 포토존을 빛내는 맞춤형 대형 오브제와 야외 조명 연출까지 한 번에 준비하세요.",
    cta: "바로가기",
    filterSize: "대형",
  },
  {
    id: 3,
    img: "/tree1.png",
    theme: "white",
    badgePrimary: "★ WINTER HOME DECO",
    badgeSecondary: "당일발송 가능",
    eyebrow: "원룸·책상·선물용으로 딱 좋은 감성 데코",
    title: "작은 공간에도 따뜻한 겨울\n테이블 미니 트리 컬렉션",
    desc: "협탁과 테이블 위에서도 포근한 연말 분위기를 완성하는 미니 트리 & 오너먼트 세트.",
    cta: "미니 트리 보기",
    filterSize: "미니",
  },
];

// ✏️ 트리 페이지 전용 정보 (상품 id → 크기 / 이미지 / 설명)
const TREE_INFO = {
  101: { size: "미니" },
  102: { size: "미니" },
  103: { size: "미니" },
  104: { size: "대형" },
  105: { size: "대형" },
  106: { size: "대형" },
  107: { size: "대형" },
};

// ✏️ 트리 구성품 목록 (public/img/tree/ 폴더에 part1.png ~ part8.png로 넣거나 경로를 수정하세요)
const TREE_PARTS = [
  {
    id: 201,
    category: "오너먼트",
    name: "클래식 골드 & 레드 볼 오너먼트 (24P)",
    desc: "유광·무광·글리터 3가지 질감으로 풍성한 볼륨 연출",
    price: 42000,
    img: "/img/tree/part1.png",
  },
  {
    id: 202,
    category: "오너먼트",
    name: "빈티지 벨벳 리본 오너먼트 세트 (12P)",
    desc: "트리에 우아한 포인트를 더하는 버건디·그린 벨벳 리본",
    price: 26500,
    img: "/img/tree/part2.png",
  },
  {
    id: 203,
    category: "LED 조명",
    name: "웜화이트 지네전구 200구 (리모컨 포함)",
    desc: "은은한 전구색 빛과 8가지 점멸 모드 지원",
    price: 48500,
    img: "/img/tree/part3.png",
  },
  {
    id: 204,
    category: "LED 조명",
    name: "코퍼 와이어 페어리 라이트 10M",
    desc: "가지 사이사이에 자연스럽게 감기는 얇은 와이어 조명",
    price: 22900,
    img: "/img/tree/part4.png",
  },
  {
    id: 205,
    category: "탑퍼·스커트",
    name: "브라스 글리터 별빛 트리 탑퍼",
    desc: "트리 꼭대기를 화려하게 마무리하는 입체 별 장식",
    price: 14000,
    img: "/img/tree/part5.png",
  },
  {
    id: 206,
    category: "탑퍼·스커트",
    name: "포근한 케이블 니트 트리 스커트",
    desc: "트리 받침대를 깔끔하게 가려주는 아이보리 패브릭",
    price: 26000,
    img: "/img/tree/part6.png",
  },
  {
    id: 207,
    category: "오너먼트",
    name: "화이트 눈꽃 & 솔방울 내추럴 픽 세트",
    desc: "겨울 숲 분위기를 살려주는 눈꽃·솔방울 장식",
    price: 15000,
    img: "/img/tree/part7.png",
  },
  {
    id: 208,
    category: "탑퍼·스커트",
    name: "체크 패턴 원형 트리 러그 매트",
    desc: "선물 상자와 함께 연출하기 좋은 클래식 타탄 매트",
    price: 24000,
    img: "/img/tree/part8.png",
  },
];

const SORTS = [
  { key: "featured", label: "추천순" },
  { key: "low", label: "낮은 가격순" },
  { key: "high", label: "높은 가격순" },
];

const getTree = (product) => {
  const t = TREE_INFO[product.id] || {};
  return {
    ...product,
    size: t.size ?? "기타",
    img: t.img || product.img,
    desc: t.desc ?? product.desc ?? "",
  };
};

// 정렬 드롭다운 컴포넌트
function SortDropdown({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  return (
    <div className={`tp-sort-wrap ${open ? "is-open" : ""}`} ref={wrapRef}>
      <button
        type="button"
        className="tp-sort"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span>{SORTS[value].label}</span>
        <ChevronDown size={15} className="tp-sort-chevron" />
      </button>

      {open && (
        <ul className="tp-sort-menu" role="listbox" aria-label="정렬 기준">
          {SORTS.map((sort, idx) => {
            const selected = idx === value;
            return (
              <li key={sort.key} role="option" aria-selected={selected}>
                <button
                  type="button"
                  className={`tp-sort-option ${selected ? "is-selected" : ""}`}
                  onClick={() => {
                    onChange(idx);
                    setOpen(false);
                  }}
                >
                  <span>{sort.label}</span>
                  {selected && <Check size={13} />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

// 이미지 파일이 아직 없을 때 경로를 안내하고, 파일을 넣으면 자동으로 이미지를 띄우는 컴포넌트
function PartImage({ src, alt, onBuy }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div className="tp-img-placeholder" aria-hidden="true">
        <ImagePlus size={22} />
        <span>{src ? `public${src}` : "이미지 추가 예정"}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      className="co-clickable"
      tabIndex={0}
      onClick={onBuy}
      onKeyDown={onBuy}
      onError={() => setFailed(true)}
    />
  );
}

export default function Tree({
  products = [],
  onAdd,
  onClose,
  wishIds = [],
  onToggleWish,
  onBuy,
}) {
  const [size, setSize] = useState("전체");
  const [sortIndex, setSortIndex] = useState(0);

  // 트리 구성품 필터 & 정렬 상태
  const [partCat, setPartCat] = useState("전체");
  const [partSortIndex, setPartSortIndex] = useState(0);

  const [slideIndex, setSlideIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const trees = useMemo(() => products.map(getTree), [products]);
  const sizes = useMemo(
    () => ["전체", ...new Set(trees.map((t) => t.size))],
    [trees],
  );

  const visibleTrees = useMemo(() => {
    const filtered = trees.filter((t) => size === "전체" || t.size === size);
    const key = SORTS[sortIndex].key;
    if (key === "low") return [...filtered].sort((a, b) => a.price - b.price);
    if (key === "high") return [...filtered].sort((a, b) => b.price - a.price);
    return filtered;
  }, [trees, size, sortIndex]);

  const partCategories = useMemo(
    () => ["전체", ...new Set(TREE_PARTS.map((p) => p.category))],
    [],
  );

  const visibleParts = useMemo(() => {
    const filtered = TREE_PARTS.filter(
      (p) => partCat === "전체" || p.category === partCat,
    );
    const key = SORTS[partSortIndex].key;
    if (key === "low") return [...filtered].sort((a, b) => a.price - b.price);
    if (key === "high") return [...filtered].sort((a, b) => b.price - a.price);
    return filtered;
  }, [partCat, partSortIndex]);

  // 슬라이더 자동 재생 (4.5초 간격)
  useEffect(() => {
    if (isPaused || HERO_SLIDES.length <= 1) return;
    const timer = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [isPaused]);

  // 뒤로가기 버튼으로 메인에 돌아오게
  useEffect(() => {
    window.history.pushState({ modal: "tree" }, "");
    const handlePopState = () => onClose?.();
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [onClose]);

  const prevSlide = () => {
    setSlideIndex(
      (prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length,
    );
  };

  const nextSlide = () => {
    setSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  const handleSlideAction = (slide) => {
    if (slide.href) {
      window.open(slide.href, "_blank", "noopener,noreferrer");
      return;
    }
    if (slide.filterSize) {
      setSize(slide.filterSize);
    }
    document
      .getElementById("tp-catalog")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  const info = (item) => ({
    name: item.name,
    price: item.price,
    img: item.img || "/tree1.png",
  });

  const handleAdd = (e, item) => {
    e.preventDefault();
    e.stopPropagation();
    onAdd?.(item.id, info(item));
  };

  const handleWish = (e, item) => {
    e.preventDefault();
    e.stopPropagation();
    onToggleWish?.(item.id, info(item));
  };

  // ✏️ 상품 이미지 클릭 → 결제 페이지
  const handleBuy = (e, item) => {
    if (e.type === "keydown" && e.key !== "Enter") return;
    e.preventDefault();
    e.stopPropagation();
    onBuy?.(item.id, {
      ...info(item),
      cat: item.size ? `${item.size} 트리` : item.category,
      desc: item.desc,
    });
  };

  return (
    <div className="tp-page">
      <main>
        {/* 상단 히어로 배너 카드 슬라이더 */}
        <div className="tp-hero-wrap">
          <section
            className="tp-hero-slider"
            aria-label="크리스마스 트리 프로모션"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
          >
            <div
              className="tp-hero-track"
              style={{ transform: `translate3d(-${slideIndex * 100}%, 0, 0)` }}
            >
              {HERO_SLIDES.map((slide) => (
                <div
                  key={slide.id}
                  className={`tp-hero-slide is-${slide.theme || "white"}`}
                  style={{ backgroundImage: `url("${slide.img}")` }}
                >
                  {/* 상단 스페셜 뱃지 */}
                  <div className="tp-hero-badges">
                    {slide.badgePrimary && (
                      <span className="tp-hero-badge is-primary">
                        {slide.badgePrimary}
                      </span>
                    )}
                    {slide.badgeSecondary && (
                      <span className="tp-hero-badge is-secondary">
                        {slide.badgeSecondary}
                      </span>
                    )}
                  </div>

                  {/* 하단 텍스트 및 CTA */}
                  {slide.title && (
                    <div className="tp-hero-inner">
                      <div className="tp-hero-caption">
                        {slide.eyebrow && (
                          <div className="tp-hero-eyebrow">
                            <span
                              className="tp-hero-bullet"
                              aria-hidden="true"
                            />
                            <span>{slide.eyebrow}</span>
                          </div>
                        )}
                        <h2>{slide.title}</h2>
                        {slide.desc && <p>{slide.desc}</p>}
                        {slide.cta && (
                          <button
                            type="button"
                            className="tp-hero-btn"
                            onClick={() => handleSlideAction(slide)}
                          >
                            <span>{slide.cta}</span>
                            <ArrowRight size={15} />
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {HERO_SLIDES.length > 1 && (
              <>
                <button
                  type="button"
                  className="tp-hero-arrow is-prev"
                  onClick={prevSlide}
                  aria-label="이전 슬라이드"
                >
                  <ChevronLeft size={20} />
                </button>
                <button
                  type="button"
                  className="tp-hero-arrow is-next"
                  onClick={nextSlide}
                  aria-label="다음 슬라이드"
                >
                  <ChevronRight size={20} />
                </button>

                {/* 우측 하단 도트 + 페이지 카운트 캡슐 */}
                <div className="tp-hero-indicator-pill">
                  <div
                    className="tp-hero-dots"
                    role="tablist"
                    aria-label="슬라이드 선택"
                  >
                    {HERO_SLIDES.map((slide, idx) => (
                      <button
                        key={slide.id}
                        type="button"
                        role="tab"
                        aria-selected={slideIndex === idx}
                        aria-label={`${idx + 1}번 슬라이드`}
                        className={slideIndex === idx ? "is-active" : ""}
                        onClick={() => setSlideIndex(idx)}
                      />
                    ))}
                  </div>
                  <span className="tp-hero-count" aria-live="polite">
                    {slideIndex + 1} / {HERO_SLIDES.length}
                  </span>
                </div>
              </>
            )}
          </section>
        </div>

        {/* 1. 트리 목록 */}
        <section
          className="tp-catalog"
          id="tp-catalog"
          aria-labelledby="tp-catalog-title"
        >
          <div className="tp-heading">
            <p className="tp-eyebrow">FIND YOUR TREE</p>
            <h2 id="tp-catalog-title">트리 컬렉션</h2>
            <p className="tp-sub">우리 집 공간에 어울리는 크기를 골라보세요</p>
          </div>

          <div className="tp-filter-row">
            <div className="tp-pills">
              {sizes.map((s) => (
                <button
                  key={s}
                  type="button"
                  className={size === s ? "is-selected" : ""}
                  onClick={() => setSize(s)}
                >
                  {s}
                </button>
              ))}
            </div>
            <SortDropdown value={sortIndex} onChange={setSortIndex} />
          </div>

          <div className="tp-result-line">
            <span>{size === "전체" ? "전체 트리" : `${size} 트리`}</span>
            <span>{visibleTrees.length}개 상품</span>
          </div>

          <div className="tp-grid">
            {visibleTrees.map((tree) => {
              const wished = wishIds.includes(tree.id);
              return (
                <article className="tp-card" key={tree.id}>
                  <div className="tp-card-image">
                    <img
                      src={tree.img}
                      alt={tree.name}
                      loading="lazy"
                      className="co-clickable"
                      tabIndex={0}
                      onClick={(e) => handleBuy(e, tree)}
                      onKeyDown={(e) => handleBuy(e, tree)}
                    />
                    <button
                      type="button"
                      className={"tp-fav" + (wished ? " is-active" : "")}
                      onClick={(e) => handleWish(e, tree)}
                      aria-label="찜하기"
                      aria-pressed={wished}
                    >
                      <Heart
                        size={18}
                        fill={wished ? "currentColor" : "none"}
                      />
                    </button>
                    <button
                      type="button"
                      className="tp-quick"
                      onClick={(e) => handleAdd(e, tree)}
                    >
                      <Plus size={16} /> 장바구니 담기
                    </button>
                  </div>
                  <p className="tp-size">{tree.size} 트리</p>
                  <h3>{tree.name}</h3>
                  {tree.desc && <p className="tp-desc">{tree.desc}</p>}
                  <div className="tp-bottom">
                    <strong>{priceLabel(tree.price)}</strong>
                    <button
                      type="button"
                      onClick={(e) => handleAdd(e, tree)}
                      aria-label={`${tree.name} 담기`}
                    >
                      <Plus size={18} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* 2. 트리 구성품 배너 (public/img/tree/baner.png 배경 적용) */}
        <section
          className="tp-parts-banner"
          id="tp-parts-banner"
          aria-labelledby="tp-parts-banner-title"
        >
          <div
            className="tp-parts-box"
            style={{
              backgroundImage: `linear-gradient(90deg, rgba(251, 250, 246, 0.95) 0%, rgba(251, 250, 246, 0.78) 40%, rgba(251, 250, 246, 0.1) 72%, rgba(251, 250, 246, 0) 100%), url("${PARTS_BANNER_IMG}")`,
            }}
          >
            <div className="tp-parts-copy">
              <span className="tp-parts-badge">
                <Sparkles size={13} /> TREE STYLING ESSENTIALS
              </span>
              <h2 id="tp-parts-banner-title">
                트리를 완성하는 <em>오너먼트 &amp; 구성품</em>
              </h2>
              <p>
                전구, 볼 오너먼트, 별빛 탑퍼부터 하단 트리 스커트까지. 선택하신
                트리와 함께 담으면 배송 한 번으로 손쉽게 연출할 수 있어요.
              </p>
              <button
                type="button"
                className="tp-parts-link"
                onClick={() =>
                  document
                    .getElementById("tp-parts-catalog")
                    ?.scrollIntoView({ behavior: "smooth" })
                }
              >
                구성품 전체 보기 <ArrowRight size={15} />
              </button>
            </div>
          </div>
        </section>

        {/* 3. 트리 구성품 상품 목록 */}
        <section
          className="tp-catalog tp-parts-catalog"
          id="tp-parts-catalog"
          aria-labelledby="tp-parts-title"
        >
          <div className="tp-heading">
            <p className="tp-eyebrow">ORNAMENTS &amp; ACCESSORIES</p>
            <h2 id="tp-parts-title">트리 구성품 컬렉션</h2>
            <p className="tp-sub">
              트리에 어울리는 조명과 오너먼트를 함께 담아보세요
            </p>
          </div>

          <div className="tp-filter-row">
            <div className="tp-pills">
              {partCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={partCat === cat ? "is-selected" : ""}
                  onClick={() => setPartCat(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
            <SortDropdown value={partSortIndex} onChange={setPartSortIndex} />
          </div>

          <div className="tp-result-line">
            <span>{partCat === "전체" ? "전체 구성품" : partCat}</span>
            <span>{visibleParts.length}개 상품</span>
          </div>

          <div className="tp-grid">
            {visibleParts.map((part) => {
              const wished = wishIds.includes(part.id);
              return (
                <article className="tp-card" key={part.id}>
                  <div className="tp-card-image">
                    <PartImage
                      src={part.img}
                      alt={part.name}
                      onBuy={(e) => handleBuy(e, part)}
                    />
                    <button
                      type="button"
                      className={"tp-fav" + (wished ? " is-active" : "")}
                      onClick={(e) => handleWish(e, part)}
                      aria-label="찜하기"
                      aria-pressed={wished}
                    >
                      <Heart
                        size={18}
                        fill={wished ? "currentColor" : "none"}
                      />
                    </button>
                    <button
                      type="button"
                      className="tp-quick"
                      onClick={(e) => handleAdd(e, part)}
                    >
                      <Plus size={16} /> 장바구니 담기
                    </button>
                  </div>
                  <p className="tp-size">{part.category}</p>
                  <h3>{part.name}</h3>
                  {part.desc && <p className="tp-desc">{part.desc}</p>}
                  <div className="tp-bottom">
                    <strong>{priceLabel(part.price)}</strong>
                    <button
                      type="button"
                      onClick={(e) => handleAdd(e, part)}
                      aria-label={`${part.name} 담기`}
                    >
                      <Plus size={18} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
