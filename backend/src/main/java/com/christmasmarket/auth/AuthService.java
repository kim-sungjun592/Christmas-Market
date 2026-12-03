package com.christmasmarket.auth;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.christmasmarket.auth.AuthDtos.ChangePasswordRequest;
import com.christmasmarket.auth.AuthDtos.LoginRequest;
import com.christmasmarket.auth.AuthDtos.SignupRequest;
import com.christmasmarket.auth.AuthDtos.UpdateProfileRequest;
import com.christmasmarket.common.ApiException;
import com.christmasmarket.user.User;
import com.christmasmarket.user.UserRepository;

@Service
public class AuthService {

    private final UserRepository users;
    private final PasswordEncoder encoder;

    public AuthService(UserRepository users, PasswordEncoder encoder) {
        this.users = users;
        this.encoder = encoder;
    }

    /** 이메일은 공백 제거 + 소문자로 통일해서 저장/비교 */
    private static String norm(String email) {
        return email == null ? "" : email.trim().toLowerCase();
    }

    @Transactional
    public User signup(SignupRequest r) {
        String email = norm(r.email());
        if (users.existsByEmail(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "이미 가입된 이메일이에요. 로그인해 주세요.");
        }
        User u = new User();
        u.setEmail(email);
        u.setName(r.name().trim());
        u.setPasswordHash(encoder.encode(r.password())); // 원문 대신 BCrypt 해시 저장
        return users.save(u);
    }

    @Transactional(readOnly = true)
    public User login(LoginRequest r) {
        // 학습용: 이메일 없음 / 비밀번호 틀림을 구분해서 안내.
        // 실서비스에서는 계정 존재 여부가 노출되지 않게 하나의 메시지로 합치는 게 좋음.
        User u = users.findByEmail(norm(r.email()))
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED,
                        "가입되지 않은 이메일이에요. 회원가입을 먼저 해주세요."));
        if (!encoder.matches(r.password(), u.getPasswordHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "비밀번호가 올바르지 않아요.");
        }
        return u;
    }

    @Transactional(readOnly = true)
    public User get(Long id) {
        return users.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "로그인이 필요해요."));
    }

    @Transactional
    public User updateProfile(Long id, UpdateProfileRequest r) {
        User u = get(id);
        u.setName(r.name().trim());
        String phone = r.phone() == null ? "" : r.phone().trim();
        u.setPhone(phone.isEmpty() ? null : phone);
        return u; // 트랜잭션 종료 시 변경 감지로 자동 UPDATE
    }

    @Transactional
    public void changePassword(Long id, ChangePasswordRequest r) {
        User u = get(id);
        if (u.getKakaoId() != null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "카카오 계정은 비밀번호가 없어요. 카카오 로그인으로 이용해주세요.");
        }
        if (!encoder.matches(r.current(), u.getPasswordHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "현재 비밀번호가 올바르지 않아요.");
        }
        u.setPasswordHash(encoder.encode(r.next()));
    }
}
