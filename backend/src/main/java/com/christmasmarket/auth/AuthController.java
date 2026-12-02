package com.christmasmarket.auth;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.christmasmarket.auth.AuthDtos.ChangePasswordRequest;
import com.christmasmarket.auth.AuthDtos.LoginRequest;
import com.christmasmarket.auth.AuthDtos.SignupRequest;
import com.christmasmarket.auth.AuthDtos.UpdateProfileRequest;
import com.christmasmarket.auth.AuthDtos.UserResponse;
import com.christmasmarket.user.User;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api")
public class AuthController {

    private final AuthService auth;
    private final SessionAuth session;

    public AuthController(AuthService auth, SessionAuth session) {
        this.auth = auth;
        this.session = session;
    }

    /** 회원가입 (가입 즉시 로그인) */
    @PostMapping("/auth/signup")
    public ResponseEntity<UserResponse> signup(@Valid @RequestBody SignupRequest r, HttpServletRequest req) {
        User u = auth.signup(r);
        session.signIn(req, u.getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(UserResponse.from(u));
    }

    @PostMapping("/auth/login")
    public UserResponse login(@Valid @RequestBody LoginRequest r, HttpServletRequest req) {
        User u = auth.login(r);
        session.signIn(req, u.getId());
        return UserResponse.from(u);
    }

    @PostMapping("/auth/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(HttpServletRequest req) {
        session.signOut(req);
    }

    /** 새로고침/재접속 시 로그인 상태 복원용 */
    @GetMapping("/auth/me")
    public UserResponse me(HttpServletRequest req) {
        return UserResponse.from(auth.get(session.requireUserId(req)));
    }

    /** 마이페이지: 이름·전화번호 수정 */
    @PutMapping("/users/me")
    public UserResponse updateProfile(@Valid @RequestBody UpdateProfileRequest r, HttpServletRequest req) {
        return UserResponse.from(auth.updateProfile(session.requireUserId(req), r));
    }

    /** 마이페이지: 비밀번호 변경 */
    @PutMapping("/users/me/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changePassword(@Valid @RequestBody ChangePasswordRequest r, HttpServletRequest req) {
        auth.changePassword(session.requireUserId(req), r);
    }
}
