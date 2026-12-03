/* 회원 API (Spring Boot). Vite 프록시: /api → http://localhost:8080
   로그인 상태는 서버가 내려주는 HttpOnly 세션 쿠키로 유지돼서 토큰을 직접 다룰 필요가 없어요. */

export async function request(path, { method = "GET", body } = {}) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      credentials: "same-origin",
    });
  } catch {
    const err = new Error(
      "서버에 연결하지 못했어요. 백엔드(localhost:8080)가 켜져 있는지 확인해주세요.",
    );
    err.network = true;
    throw err;
  }

  if (res.status === 204) return null;

  let data = null;
  try {
    data = await res.json();
  } catch {
    /* 본문이 없거나 JSON이 아님 */
  }

  if (!res.ok) {
    // Vite 프록시는 백엔드가 꺼져 있으면 5xx 를 돌려줌
    const fallback =
      res.status >= 500
        ? "서버에 연결하지 못했어요. 백엔드(localhost:8080)가 켜져 있는지 확인해주세요."
        : "요청에 실패했어요.";
    const err = new Error(data?.message || fallback);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const signup = ({ name, email, password }) =>
  request("/auth/signup", { method: "POST", body: { name, email, password } });

export const login = ({ email, password }) =>
  request("/auth/login", { method: "POST", body: { email, password } });

export const logout = () => request("/auth/logout", { method: "POST" });

export const me = () => request("/auth/me");

export const updateProfile = ({ name, phone }) =>
  request("/users/me", { method: "PUT", body: { name, phone } });

export const changePassword = ({ current, next }) =>
  request("/users/me/password", {
    method: "PUT",
    body: { current, next },
  });
