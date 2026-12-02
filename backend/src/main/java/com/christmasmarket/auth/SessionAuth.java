package com.christmasmarket.auth;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import com.christmasmarket.common.ApiException;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;

/** HttpSession 기반 로그인 상태 관리 (세션 ID는 HttpOnly 쿠키로 전달됨) */
@Component
public class SessionAuth {
    private static final String UID = "uid";

    /** 로그인 처리. 기존 세션은 폐기하고 새로 발급 (세션 고정 공격 방지) */
    public void signIn(HttpServletRequest req, Long userId) {
        HttpSession old = req.getSession(false);
        if (old != null) {
            old.invalidate();
        }
        req.getSession(true).setAttribute(UID, userId);
    }

    public void signOut(HttpServletRequest req) {
        HttpSession s = req.getSession(false);
        if (s != null) {
            s.invalidate();
        }
    }

    public Long requireUserId(HttpServletRequest req) {
        HttpSession s = req.getSession(false);
        Object uid = (s == null) ? null : s.getAttribute(UID);
        if (uid instanceof Long id) {
            return id;
        }
        throw new ApiException(HttpStatus.UNAUTHORIZED, "로그인이 필요해요.");
    }
}
