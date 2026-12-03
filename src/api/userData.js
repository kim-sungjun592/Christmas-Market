/* 계정별 데이터 동기화 (찜, 장바구니, 주문, 배송지, 쿠폰 …)
   - 서버(Spring Boot DB)가 원본, localStorage 는 빠르게 읽기 위한 캐시
   - 저장: saveUserData() → localStorage 즉시 + 로그인 상태면 서버에 0.4초 후 저장
   - 로그인/접속: hydrateUserData() → 서버 데이터를 localStorage 로 내려받음 */
import { request } from "./auth";

export const USER_KEYS = [
  "cm_wish", // 찜
  "cm_cart", // 장바구니
  "cm_orders", // 주문 내역
  "cm_addresses", // 배송지
  "cm_coupons", // 쿠폰
  "cm_gift", // 기프트카드/적립
  "cm_subs", // 정기배송
  "cm_reviews", // 후기
  "cm_inq", // 1:1 문의
  "cm_refund", // 환불 계좌
  "cm_recent", // 최근 본 상품
];
const OWNER_KEY = "cm_data_owner"; // 지금 localStorage 데이터가 누구(계정) 것인지

let syncOn = false; // 로그인 상태에서만 서버로 보냄
const timers = new Map(); // key → 저장 예약 타이머
const latest = new Map(); // key → 아직 서버에 안 보낸 최신 값

const readLocal = (k) => {
  try {
    const v = JSON.parse(localStorage.getItem(k));
    return v === null ? undefined : v;
  } catch {
    return undefined;
  }
};

export function setSyncEnabled(on) {
  syncOn = on;
  if (!on) {
    timers.forEach(clearTimeout);
    timers.clear();
    latest.clear();
  }
}

async function push(key, retry = true) {
  if (!latest.has(key)) return;
  const value = latest.get(key);
  latest.delete(key);
  timers.delete(key);
  try {
    await request(`/users/me/data/${key}`, { method: "PUT", body: { value } });
  } catch (e) {
    // 일시적인 오류면 3초 뒤 한 번 더 시도 (그 사이 더 새 값이 있으면 그걸 보냄)
    if (retry && syncOn && e.status !== 401) {
      setTimeout(() => {
        if (!latest.has(key)) latest.set(key, value);
        push(key, false);
      }, 3000);
    }
  }
}

/** localStorage 에 저장하고, 로그인 상태면 서버에도 저장 */
export function saveUserData(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* 저장 실패 무시 */
  }
  if (!syncOn || !USER_KEYS.includes(key)) return;
  latest.set(key, value);
  clearTimeout(timers.get(key));
  timers.set(key, setTimeout(() => push(key), 400));
}

/** 대기 중인 변경을 지금 바로 서버에 저장 (로그아웃 직전에 사용) */
export async function flushUserData() {
  const keys = [...latest.keys()];
  keys.forEach((k) => clearTimeout(timers.get(k)));
  await Promise.all(keys.map((k) => push(k, false)));
}

/** 로그아웃 시: 이 브라우저에 남은 내 데이터 지우기 (서버 데이터는 그대로) */
export function clearUserData() {
  USER_KEYS.forEach((k) => localStorage.removeItem(k));
  localStorage.removeItem(OWNER_KEY);
}

const asArray = (v) => (Array.isArray(v) ? v : []);

/** 로그인 전(게스트)에 담아둔 장바구니를 계정 장바구니에 합침 */
function mergeCart(server, guest) {
  const out = asArray(server).map((x) => ({ ...x }));
  for (const g of asArray(guest)) {
    const hit = out.find((x) => x.id === g.id);
    if (hit) hit.qty = Math.min(99, (hit.qty || 1) + (g.qty || 1));
    else out.push({ ...g });
  }
  return out;
}
function mergeWish(server, guest) {
  const base = asArray(server);
  return [...base, ...asArray(guest).filter((g) => !base.some((s) => s.id === g.id))];
}

/** 로그인/접속 직후: 서버에 저장된 내 데이터를 localStorage 로 내려받음
 *  - 같은 계정이 쓰던 캐시   → 서버 값이 우선
 *  - 다른 계정이 쓰던 데이터 → 버림 (계정끼리 섞이지 않게)
 *  - 로그인 전(게스트) 데이터 → 장바구니·찜은 합치고, 서버에 없는 항목은 서버로 올림 */
export async function hydrateUserData(userId) {
  const server = (await request("/users/me/data")) || {};
  const owner = localStorage.getItem(OWNER_KEY);
  if (owner && owner !== String(userId)) {
    USER_KEYS.forEach((k) => localStorage.removeItem(k));
  }
  const guest = !owner; // 로그인 전 데이터 또는 이 기능 도입 전 데이터

  for (const key of USER_KEYS) {
    const has = Object.prototype.hasOwnProperty.call(server, key);
    const local = readLocal(key);
    const hasLocal =
      local !== undefined && !(Array.isArray(local) && local.length === 0);

    let final;
    let upload = false;
    if (guest && (key === "cm_cart" || key === "cm_wish")) {
      final =
        key === "cm_cart"
          ? mergeCart(server[key], local)
          : mergeWish(server[key], local);
      upload =
        final.length > 0 && JSON.stringify(final) !== JSON.stringify(server[key]);
    } else if (has) {
      final = server[key];
    } else if (hasLocal) {
      final = local;
      upload = true;
    } else {
      continue;
    }

    localStorage.setItem(key, JSON.stringify(final));
    if (upload) {
      try {
        await request(`/users/me/data/${key}`, {
          method: "PUT",
          body: { value: final },
        });
      } catch {
        /* 실패하면 다음 접속 때 다시 올림 */
      }
    }
  }
  localStorage.setItem(OWNER_KEY, String(userId));
}

// 탭을 닫거나 이동할 때, 아직 못 보낸 변경이 있으면 마지막으로 전송
if (typeof window !== "undefined") {
  window.addEventListener("pagehide", () => {
    if (!syncOn) return;
    latest.forEach((value, key) => {
      fetch(`/api/users/me/data/${key}`, {
        method: "PUT",
        keepalive: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ value }),
      }).catch(() => {});
    });
  });
}
