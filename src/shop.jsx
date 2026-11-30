import { useMemo, useState, useEffect, useRef } from "react";
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Gift,
  Heart,
  Plus,
  Search,
  X,
} from "lucide-react";
import "./shop.css";

const priceLabel = (price) => `₩${price.toLocaleString("ko-KR")}`;

// ============================================================
// ✏️ 시즌 셀렉션 상품 이미지 — 이미지를 바꾸고 싶으면 여기만 수정하세요!
//   · 왼쪽 숫자 = 상품 id, 오른쪽 = 이미지 파일명 (public/img/shop/ 폴더 안)
//   · "/로 시작하는 경로"나 "https://..." 주소를 넣으면 그대로 사용해요
//   · "" (빈칸)으로 두면 메인 페이지의 상품 이미지를 대신 보여줘요
// ============================================================
const SHOP_IMG_DIR = "/img/shop/";
const SEASON_IMAGES = {
  1: "mug.jpg", // 크리스마스 머그컵
  2: "socks.jpg", // 크리스마스 니트 양말 세트
  3: "giftbox.jpg", // 크리스마스 선물 상자 세트
  4: "candle.jpg", // 크리스마스 향초
  101: "shopbody1.png", // 모던하우스 트윙클트리
  102: "collection.png",
  103: "collection1.png",
  104: "collection2.png",
  105: "collection3.png",
  106: "collection4.png",
  107: "collection5.png",
  108: "collection6.png",
};

const resolveSeasonImg = (id) => {
  const file = SEASON_IMAGES[id];
  if (!file) return "";
  return /^(\/|https?:\/\/|data:)/.test(file) ? file : SHOP_IMG_DIR + file;
};

// ✏️ Shop 페이지 전용 상품 정보 (이름 / 카테고리 / 가격 / 설명)
// ※ 이미지는 위의 SEASON_IMAGES 에서 바꿔요
const SHOP_PRODUCTS = {
  1: {
    name: "크리스마스 머그컵",
    cat: "리빙",
    price: 14900,
    desc: "따뜻한 겨울 감성을 담은 특별한 머그컵",
  },
  2: {
    name: "크리스마스 니트 양말 세트",
    cat: "패션",
    price: 19900,
    desc: "귀여운 디자인과 포근함을 담은 겨울 양말 세트",
  },
  3: {
    name: "크리스마스 선물 상자 세트",
    cat: "선물",
    price: 39900,
    desc: "마음을 전하는 크리스마스 선물 세트",
  },
  4: {
    name: "크리스마스 향초",
    cat: "리빙",
    price: 24900,
    desc: "은은한 향으로 포근한 연말 분위기를 더하는 향초",
  },
  101: {
    name: "모던하우스",
    cat: "트리",
    price: 36000,
    desc: "트윙클트리 6P 티라이트 캔들",
  },
  102: {
    name: "아틀리에 노엘 (Atelier Noël)",
    cat: "패션",
    price: 45000,
    desc: "골드 스타 자수 버건디 벨벳 베레모 & 파우치 기프트 세트",
  },
  103: {
    name: "로열 버건디 캐시미어 & 시어링 양털 슬리퍼",
    cat: "패션",
    price: 38000,
    desc: "발끝을 부드럽게 감싸는 천연 양털 안감과 섬세한 골드 눈꽃 자수가 새겨진 프리미엄 룸슈즈",
  },
  104: {
    name: "퓨어 캐시미어 스노우 자수 립 니트 미튼",
    cat: "패션",
    price: 259000,
    desc: "상급 스코틀랜드산 캐시미어 100% 원사와 립조직 커프스, 정교한 눈꽃 금사 자수의 벙어리장갑",
  },
  105: {
    name: "수작업 에메랄드 입체 유리 볼",
    cat: "선물",
    price: 345000,
    desc: "헤리티지 24k 골드 필리그리 블로운 글라스 오너먼트 4P 키프세이크 세트",
  },
  106: {
    name: "회전하는 황동 눈꽃 캔들 캐러셀 & 스파이스 소이 캔들",
    cat: "리빙",
    price: 299000,
    desc: "캔들의 온기로 황동 눈꽃 팬던트가 회전하며 벽면에 춤추는 빛 그림자를 연출하는 마법 같은 캔들",
  },
  107: {
    name: "포레스트그린 너트크래커 기계식 우든 뮤직박스",
    cat: "리빙",
    price: 310000,
    desc: "황동 기어와 원목 조각 호두까기 인형이 차이콥스키 호두까기 인형 모음곡을 들려주는 클래식 오르골",
  },
  108: {
    name: "노르딕 보태니컬 골드림 크리스탈 홀리데이 와인 디켄터",
    cat: "리빙",
    price: 410000,
    desc: "솔잎과 열매를 입체 각인한 핸드블로운 엠버 & 에메랄드 크리스탈에 솔방울 황동 스토퍼가 더해진 디켄터",
  },
};

// 키즈 배너/상품
const CATEGORY_BANNERS = [
  {
    id: "kids",
    title: "키즈GIFT",
    subtitle: "아이의 첫 크리스마스를 위한 포근한 선물",
    bgImg: "/img/shop/kids.png",
    targetCategory: "전체 상품",
    products: [
      {
        id: 201,
        name: "산타 아기 니트 모자",
        cat: "유아용",
        price: 18000,
        img: "/img/shop/kids1.png",
        desc: "부드러운 순면으로 만든 포근한 유아용 산타 모자",
      },
      {
        id: 202,
        name: "루돌프 애착 인형",
        cat: "유아용",
        price: 26000,
        img: "/img/shop/kids2.png",
        desc: "아이 품에 쏙 들어오는 말랑한 루돌프 인형",
      },
      {
        id: 203,
        name: "크리스마스 유아 내복 세트",
        cat: "유아용",
        price: 32000,
        img: "/img/shop/kids3.png",
        desc: "피부에 자극 없는 겨울 감성 실내복 세트",
      },
      {
        id: 204,
        name: "눈사람 원목 딸랑이",
        cat: "유아용",
        price: 15000,
        img: "/img/shop/kids4.png",
        desc: "안전한 무독성 마감의 크리스마스 원목 장난감",
      },
      {
        id: 205,
        name: "키즈 포근 털 부츠",
        cat: "유아용",
        price: 38000,
        img: "/img/shop/kids5.png",
        desc: "미끄럼 방지 바닥이 적용된 따뜻한 겨울 부츠",
      },
      {
        id: 206,
        name: "키즈 캐리턱 털 가방",
        cat: "유아용",
        price: 28000,
        img: "/img/shop/kids6.png",
        desc: "아이의 겨울 외출을 위한 귀여운 털 가방",
      },
      {
        id: 207,
        name: "72색 색칠공부 세트 ",
        cat: "유아용",
        price: 28000,
        img: "/img/shop/kids7.png",
        desc: "아이의 창의력을 키워주는 색칠공부 세트",
      },
      {
        id: 208,
        name: "은은한 LED 조명과 오르골 ",
        cat: "유아용",
        price: 28000,
        img: "/img/shop/kids8.png",
        desc: "멜로디에 맞춰 춤추는 발레리나 비밀 보석함",
      },
      {
        id: 209,
        name: "키즈 카메라 ",
        cat: "유아용",
        price: 28000,
        img: "/img/shop/kids9.png",
        desc: "아이의 첫 사진을 담아주는 귀여운 키즈 카메라",
      },
    ],
  },
  // 홈파티 배너/상품
  {
    id: "home-party",
    title: "홈파티 에디션",
    subtitle: "따뜻한 연말 식탁을 완성하는 테이블웨어",
    bgImg: "/img/shop/party.png",
    targetCategory: "리빙",
    products: [
      {
        id: 301,
        name: "크리스마스 와인잔 세트",
        cat: "리빙",
        price: 29000,
        img: "/img/shop/party.png",
      },
      {
        id: 302,
        name: "홀리데이 테이블 러너",
        cat: "리빙",
        price: 22000,
        img: "/img/shop/party1.png",
      },
      {
        id: 303,
        name: "골드 림 디너 플레이트",
        cat: "리빙",
        price: 34000,
        img: "/img/shop/party2.png",
      },
      {
        id: 304,
        name: "트리 캔들 홀더",
        cat: "리빙",
        price: 19000,
        img: "/img/shop/party3.png",
      },
      {
        id: 305,
        name: "빈티지 골드 커트러리 & 냅킨 링 세트",
        cat: "리빙",
        price: 38000,
        img: "/img/shop/party4.png",
      },
      {
        id: 306,
        name: "에버그린 베리 테이블 센터피스",
        cat: "리빙",
        price: 29000,
        img: "/img/shop/party5.png",
      },
      {
        id: 307,
        name: "홀리데이 2단 디저트 스탠드",
        cat: "리빙",
        price: 39000,
        img: "/img/shop/party6.png",
      },
    ],
  },
];

// App.jsx 상품 + 위에서 바꾼 값 = Shop에 보여줄 최종 상품
const getShopProduct = (product) => {
  const s = SHOP_PRODUCTS[product.id] || {};
  const mainImg = product.img || product.image;
  return {
    ...product,
    name: s.name ?? product.name,
    cat: s.cat ?? product.cat ?? product.category,
    price: s.price ?? product.price,
    desc: s.desc ?? product.desc ?? "",
    img: resolveSeasonImg(product.id) || mainImg,
    mainImg,
  };
};

// Shop 전용 이미지 파일이 없으면 메인 이미지로 대신 보여주기 (한 번만 시도)
const fallbackToMainImage = (e, product) => {
  const main = product.mainImg;
  if (!main || e.currentTarget.dataset.fallback) return;
  e.currentTarget.dataset.fallback = "1";
  e.currentTarget.src = main;
};

// 재사용 가능한 하단 배너 컴포넌트 (각 배너가 독립적으로 스크롤됨)
function CategoryBanner({ banner, onSelectCategory, onAddToCart, onBuy }) {
  const carouselRef = useRef(null);

  const scrollCarousel = (direction) => {
    const track = carouselRef.current;
    if (!track) return;
    const amount = track.clientWidth * 0.75;
    track.scrollBy({
      left: direction === "left" ? -amount : amount,
      behavior: "smooth",
    });
  };

  return (
    <section
      className="shop-category-banner-box"
      aria-labelledby={`banner-title-${banner.id}`}
    >
      {/* 왼쪽: 배경 이미지로 꽉 채운 영역 */}
      <div
        className="banner-left-category"
        style={{ backgroundImage: `url(${banner.bgImg})` }}
      >
        <div className="banner-left-header">
          <h2 id={`banner-title-${banner.id}`}>{banner.title}</h2>
          <p>{banner.subtitle}</p>
        </div>

        <button
          type="button"
          className="banner-left-btn"
          onClick={() => onSelectCategory(banner.targetCategory || "전체 상품")}
        >
          전체보기 <ArrowRight size={14} />
        </button>
      </div>

      {/* 오른쪽: 상품 이미지 캐러셀 */}
      <div className="banner-right-carousel">
        <button
          type="button"
          className="banner-carousel-arrow prev"
          onClick={() => scrollCarousel("left")}
          aria-label={`이전 ${banner.title} 상품`}
        >
          <ChevronLeft size={20} />
        </button>

        <div className="banner-carousel-track" ref={carouselRef}>
          {banner.products.map((item) => (
            <article className="banner-carousel-item" key={item.id}>
              <div className="banner-item-thumb">
                <img
                  src={item.img}
                  alt={item.name}
                  loading="lazy"
                  className="co-clickable"
                  tabIndex={0}
                  onClick={(e) => onBuy?.(e, item)}
                  onKeyDown={(e) => onBuy?.(e, item)}
                />
                <button
                  type="button"
                  className="banner-item-add"
                  onClick={(e) => onAddToCart(e, item)}
                  aria-label={`${item.name} 담기`}
                >
                  <Plus size={16} />
                </button>
              </div>
              <div className="banner-item-meta">
                <p className="banner-item-cat">{item.cat}</p>
                <h3>{item.name}</h3>
                <strong>{priceLabel(item.price)}</strong>
              </div>
            </article>
          ))}
        </div>

        <button
          type="button"
          className="banner-carousel-arrow next"
          onClick={() => scrollCarousel("right")}
          aria-label={`다음 ${banner.title} 상품`}
        >
          <ChevronRight size={20} />
        </button>
      </div>
    </section>
  );
}

// ✏️ 수정: wishIds(찜한 상품 id 목록)와 onToggleWish는 App.jsx에서 받아요 (헤더 하트와 연결)
export default function Shop({
  products,
  onAdd,
  onClose,
  wishIds = [],
  onToggleWish,
  onBuy,
}) {
  const [selectedCategory, setSelectedCategory] = useState("전체 상품");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("featured");

  const shopProducts = useMemo(() => products.map(getShopProduct), [products]);

  useEffect(() => {
    window.history.pushState({ modal: "shop" }, "");
    const handlePopState = () => onClose();
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [onClose]);

  const categories = useMemo(() => {
    return ["전체 상품", ...new Set(shopProducts.map((p) => p.cat))];
  }, [shopProducts]);

  const visibleProducts = useMemo(() => {
    const term = search.trim().toLowerCase();
    const filtered = shopProducts.filter((product) => {
      const cat = product.cat;
      const categoryMatch =
        selectedCategory === "전체 상품" || cat === selectedCategory;
      const searchMatch =
        !term || `${product.name} ${cat}`.toLowerCase().includes(term);
      return categoryMatch && searchMatch;
    });
    return sort === "price"
      ? [...filtered].sort((a, b) => a.price - b.price)
      : filtered;
  }, [shopProducts, search, selectedCategory, sort]);

  // ✏️ 수정: 찜하기 → App.jsx의 찜 목록에 (이름/가격/이미지와 함께) 저장
  const toggleFavorite = (e, product) => {
    e.preventDefault();
    e.stopPropagation();
    onToggleWish?.(product.id, {
      name: product.name,
      price: product.price,
      img: product.img,
    });
  };

  const handleAddToCart = (e, product) => {
    e.preventDefault();
    e.stopPropagation();
    onAdd(product.id, {
      name: product.name,
      price: product.price,
      img: product.img,
    });
  };

  // ✏️ 상품 이미지 클릭 → 결제 페이지 (Shop에 보이는 이름/가격/이미지 그대로 전달)
  const buyFromImage = (e, product) => {
    if (e.type === "keydown" && e.key !== "Enter") return;
    e.preventDefault();
    e.stopPropagation();
    onBuy?.(product.id, {
      name: product.name,
      price: product.price,
      img: e.currentTarget.getAttribute("src") || product.img,
      cat: product.cat,
      desc: product.desc,
    });
  };

  return (
    <div className="market-site shop-page">
      <main>
        {/* 상단 인트로 영역 */}
        <section className="shop-intro" aria-labelledby="shop-title">
          <div className="shop-intro-copy">
            <p className="eyebrow">THE CHRISTMAS MARKET · 2026</p>
            <h1 id="shop-title">
              겨울의 작은 기적을
              <br />
              <em>골라보세요</em>
            </h1>
            <p>마음을 따뜻하게 채워줄 시즌 아이템을 한곳에 모았어요.</p>
            <a
              href="#shop-products"
              className="shop-intro-link"
              onClick={(e) => {
                e.preventDefault();
                document
                  .getElementById("shop-products")
                  .scrollIntoView({ behavior: "smooth" });
              }}
            >
              상품 둘러보기 <ArrowRight size={15} />
            </a>
          </div>
          <div className="shop-intro-art" aria-hidden="true">
            <img src="/img/shop/main.png" alt="Holiday Art" />
            <span className="shop-art-seal">
              <Gift size={18} />
              <small>
                GIVE A<br />
                LITTLE JOY
              </small>
            </span>
          </div>
        </section>

        <section
          className="shop-catalog"
          id="shop-products"
          aria-labelledby="catalog-title"
        >
          {/* 검색 및 카테고리 영역 */}
          <div className="shop-catalog-heading">
            <div>
              <p className="eyebrow">FIND YOUR HOLIDAY</p>
              <h2 id="catalog-title">시즌 셀렉션</h2>
              <p className="shop-catalog-subtitle">
                작은 설렘을 더해줄 크리스마스 아이템
              </p>
            </div>
            <label className="shop-search">
              <Search size={17} aria-hidden="true" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="상품명 또는 카테고리 검색"
              />
              {search && (
                <button type="button" onClick={() => setSearch("")}>
                  <X size={15} />
                </button>
              )}
            </label>
          </div>

          <div className="shop-category-row" id="shop-categories">
            <div className="shop-category-pills">
              {categories.map((category) => (
                <button
                  key={category}
                  type="button"
                  className={selectedCategory === category ? "is-selected" : ""}
                  onClick={() => setSelectedCategory(category)}
                >
                  {category}
                </button>
              ))}
            </div>
            <button
              className="shop-sort"
              type="button"
              onClick={() =>
                setSort((current) =>
                  current === "featured" ? "price" : "featured",
                )
              }
            >
              {sort === "featured" ? "추천순" : "낮은 가격순"}
              <ChevronDown size={15} />
            </button>
          </div>

          <div className="shop-result-line">
            <span>{selectedCategory}</span>
            <span>{visibleProducts.length}개 상품</span>
          </div>

          {visibleProducts.length ? (
            <div className="shop-product-grid">
              {visibleProducts.map((product) => (
                <article className="shop-product-card" key={product.id}>
                  <div className="shop-product-image">
                    <img
                      src={product.img}
                      alt={product.name}
                      loading="lazy"
                      className="co-clickable"
                      tabIndex={0}
                      onClick={(e) => buyFromImage(e, product)}
                      onKeyDown={(e) => buyFromImage(e, product)}
                      onError={(e) => fallbackToMainImage(e, product)}
                    />
                    <button
                      type="button"
                      className={`shop-favorite ${wishIds.includes(product.id) ? "is-active" : ""}`}
                      onClick={(e) => toggleFavorite(e, product)}
                      aria-label="찜하기"
                    >
                      <Heart
                        size={18}
                        fill={
                          wishIds.includes(product.id) ? "currentColor" : "none"
                        }
                      />
                    </button>
                    <button
                      type="button"
                      className="shop-quick-add"
                      onClick={(e) => handleAddToCart(e, product)}
                    >
                      <Plus size={16} /> 장바구니 담기
                    </button>
                  </div>
                  <p className="shop-product-category">{product.cat}</p>
                  <h3>{product.name}</h3>
                  {product.desc && (
                    <p className="shop-product-desc">{product.desc}</p>
                  )}
                  <div className="shop-product-bottom">
                    <strong>{priceLabel(product.price)}</strong>
                    <button
                      type="button"
                      onClick={(e) => handleAddToCart(e, product)}
                    >
                      <Plus size={18} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="shop-empty">
              <Search size={22} />
              <p>검색 결과가 없어요.</p>
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setSelectedCategory("전체 상품");
                }}
              >
                전체 상품 보기
              </button>
            </div>
          )}
        </section>

        {/* 하단 카테고리 배너 목록 */}
        {CATEGORY_BANNERS.map((banner) => (
          <CategoryBanner
            key={banner.id}
            banner={banner}
            onAddToCart={handleAddToCart}
            onBuy={buyFromImage}
            onSelectCategory={(category) => {
              setSelectedCategory(category);
              document
                .getElementById("shop-products")
                ?.scrollIntoView({ behavior: "smooth" });
            }}
          />
        ))}
      </main>
    </div>
  );
}
