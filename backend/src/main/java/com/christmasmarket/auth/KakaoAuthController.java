package com.christmasmarket.auth;

import java.net.URI;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.christmasmarket.user.User;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;

/**
 * 카카오 로그인 흐름 (브라우저가 직접 이동하는 주소들)
 *  1) GET /api/auth/kakao/login     → 카카오 로그인 화면으로 이동
 *  2) GET /api/auth/kakao/callback  → 카카오가 코드를 들고 돌아옴 → 로그인 처리 → 프론트로 이동
 */
@RestController
@RequestMapping("/api/auth/kakao")
public class KakaoAuthController {

    private static final Logger log = LoggerFactory.getLogger(KakaoAuthController.class);
    private static final String STATE_ATTR = "kakao_state";

    private final KakaoAuthService kakao;
    private final SessionAuth session;
    private final String frontendUrl;

    public KakaoAuthController(KakaoAuthService kakao, SessionAuth session,
            @Value("${app.frontend-url}") String frontendUrl) {
        this.kakao = kakao;
        this.session = session;
        this.frontendUrl = frontendUrl;
    }

    @GetMapping("/login")
    public ResponseEntity<Void> login(HttpServletRequest req) {
        if (!kakao.enabled()) {
            return redirect(frontendUrl + "/?kakao=error&reason=not_configured");
        }
        String state = UUID.randomUUID().toString();
        req.getSession(true).setAttribute(STATE_ATTR, state);
        return redirect(kakao.authorizeUrl(state));
    }

    @GetMapping("/callback")
    public ResponseEntity<Void> callback(
            @RequestParam(value = "code", required = false) String code,
            @RequestParam(value = "state", required = false) String state,
            @RequestParam(value = "error", required = false) String error,
            HttpServletRequest req) {

        HttpSession s = req.getSession(false);
        Object expected = (s == null) ? null : s.getAttribute(STATE_ATTR);
        if (s != null) {
            s.removeAttribute(STATE_ATTR); // state 는 한 번만 사용
        }

        if (error != null) { // 사용자가 카카오 화면에서 취소한 경우 등
            return fail("cancelled");
        }
        if (code == null || expected == null || !expected.equals(state)) {
            return fail("state");
        }

        try {
            KakaoAuthService.Profile profile = kakao.fetchProfile(code);
            User user = kakao.loginOrSignup(profile);
            session.signIn(req, user.getId());
            return redirect(frontendUrl + "/?kakao=success");
        } catch (RuntimeException e) {
            log.warn("카카오 로그인 실패: {}", e.toString());
            return fail("failed");
        }
    }

    private ResponseEntity<Void> fail(String reason) {
        return redirect(frontendUrl + "/?kakao=error&reason=" + reason);
    }

    private static ResponseEntity<Void> redirect(String url) {
        return ResponseEntity.status(HttpStatus.FOUND).location(URI.create(url)).build();
    }
}
