package com.christmasmarket.auth;

import com.christmasmarket.user.User;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** 요청/응답 DTO 모음 (비밀번호·해시는 응답에 절대 포함하지 않음) */
public final class AuthDtos {
    private AuthDtos() {}

    public record SignupRequest(
            @NotBlank(message = "이름을 입력해주세요.")
            @Size(max = 50, message = "이름은 50자 이하로 입력해주세요.")
            String name,

            @NotBlank(message = "이메일을 입력해주세요.")
            @Email(message = "이메일 형식을 확인해주세요.")
            @Size(max = 100, message = "이메일은 100자 이하로 입력해주세요.")
            String email,

            @NotBlank(message = "비밀번호를 입력해주세요.")
            @Size(min = 6, max = 64, message = "비밀번호는 6자 이상 64자 이하여야 해요.")
            String password) {}

    public record LoginRequest(
            @NotBlank(message = "이메일을 입력해주세요.") String email,
            @NotBlank(message = "비밀번호를 입력해주세요.") String password) {}

    public record UpdateProfileRequest(
            @NotBlank(message = "이름을 입력해주세요.")
            @Size(max = 50, message = "이름은 50자 이하로 입력해주세요.")
            String name,

            @Size(max = 20, message = "전화번호는 20자 이하로 입력해주세요.")
            String phone) {}

    public record ChangePasswordRequest(
            @NotBlank(message = "현재 비밀번호를 입력해주세요.") String current,

            @NotBlank(message = "새 비밀번호를 입력해주세요.")
            @Size(min = 6, max = 64, message = "새 비밀번호는 6자 이상 64자 이하여야 해요.")
            String next) {}

    /** provider: "kakao"(카카오로 가입) 또는 "local"(이메일로 가입) */
    public record UserResponse(Long id, String name, String email, String phone, String provider) {
        public static UserResponse from(User u) {
            return new UserResponse(u.getId(), u.getName(), u.getEmail(), u.getPhone(),
                    u.getKakaoId() != null ? "kakao" : "local");
        }
    }
}
