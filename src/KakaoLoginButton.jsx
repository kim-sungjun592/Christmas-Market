import "./KakaoLoginButton.css";

/* 카카오 로그인 버튼.
   누르면 백엔드(/api/auth/kakao/login)로 이동 → 카카오 로그인 화면 → 다시 우리 사이트로 돌아와요.
   ※ 서비스 공개 전에는 카카오 디자인 가이드의 공식 버튼 이미지/심볼로 바꿔주세요. */
export default function KakaoLoginButton({
  label = "카카오로 시작하기",
  onClick,
}) {
  const go = () => {
    onClick?.(); // 이동 전에 해둘 일 (예: 로그인 후 장바구니 결제로 이어가기 표시)
    window.location.href = "/api/auth/kakao/login";
  };
  return (
    <button type="button" className="kakao-btn" onClick={go}>
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M12 3C6.48 3 2 6.58 2 11c0 2.84 1.87 5.33 4.69 6.75l-.95 3.48c-.08.3.26.54.52.37l4.15-2.76c.52.07 1.05.11 1.59.11 5.52 0 10-3.58 10-8s-4.48-8-10-8z"
        />
      </svg>
      <span>{label}</span>
    </button>
  );
}
