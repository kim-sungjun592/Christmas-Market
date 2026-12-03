package com.christmasmarket.auth;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;

import com.christmasmarket.common.ApiException;
import com.christmasmarket.user.User;
import com.christmasmarket.user.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;

/** 카카오 로그인 (REST API 방식): 인가 코드 → 토큰 → 사용자 정보 → 우리 서비스 계정 */
@Service
public class KakaoAuthService {

    private static final String AUTHORIZE_URL = "https://kauth.kakao.com/oauth/authorize";
    private static final String TOKEN_URL = "https://kauth.kakao.com/oauth/token";
    private static final String USER_ME_URL = "https://kapi.kakao.com/v2/user/me";

    /** 카카오에서 받아온 사용자 정보 (회원번호 + 닉네임) */
    public record Profile(long id, String nickname) {}

    private final String clientId;
    private final String clientSecret;
    private final String redirectUri;
    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final RestClient http;

    public KakaoAuthService(
            @Value("${kakao.client-id:}") String clientId,
            @Value("${kakao.client-secret:}") String clientSecret,
            @Value("${kakao.redirect-uri}") String redirectUri,
            UserRepository users,
            PasswordEncoder encoder) {
        this.clientId = clientId;
        this.clientSecret = clientSecret;
        this.redirectUri = redirectUri;
        this.users = users;
        this.encoder = encoder;

        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(5000);
        factory.setReadTimeout(5000);
        this.http = RestClient.builder().requestFactory(factory).build();
    }

    /** REST API 키가 설정돼 있어야 사용 가능 */
    public boolean enabled() {
        return !clientId.isBlank();
    }

    private static String enc(String v) {
        return URLEncoder.encode(v, StandardCharsets.UTF_8);
    }

    /** 카카오 로그인 화면 주소 (state: 위조 요청 방지용 일회용 값) */
    public String authorizeUrl(String state) {
        return AUTHORIZE_URL
                + "?response_type=code"
                + "&client_id=" + enc(clientId)
                + "&redirect_uri=" + enc(redirectUri)
                + "&state=" + enc(state);
    }

    /** 인가 코드로 토큰을 받고, 그 토큰으로 카카오 사용자 정보를 조회 */
    public Profile fetchProfile(String code) {
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("grant_type", "authorization_code");
        form.add("client_id", clientId);
        form.add("redirect_uri", redirectUri);
        form.add("code", code);
        if (!clientSecret.isBlank()) {
            form.add("client_secret", clientSecret);
        }

        JsonNode token = http.post()
                .uri(TOKEN_URL)
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body(form)
                .retrieve()
                .body(JsonNode.class);
        String accessToken = token == null ? "" : token.path("access_token").asText("");
        if (accessToken.isBlank()) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "카카오 토큰을 받지 못했어요.");
        }

        JsonNode me = http.get()
                .uri(USER_ME_URL)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken)
                .retrieve()
                .body(JsonNode.class);
        long id = me == null ? 0 : me.path("id").asLong(0);
        if (id == 0) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "카카오 사용자 정보를 받지 못했어요.");
        }

        String nickname = me.path("kakao_account").path("profile").path("nickname").asText("");
        if (nickname.isBlank()) {
            nickname = me.path("properties").path("nickname").asText("");
        }
        if (nickname.isBlank()) {
            nickname = "카카오 사용자";
        }
        return new Profile(id, nickname);
    }

    /** 이미 가입한 카카오 회원이면 로그인, 처음이면 계정을 만들어서 로그인 */
    @Transactional
    public User loginOrSignup(Profile p) {
        return users.findByKakaoId(p.id()).orElseGet(() -> {
            User u = new User();
            u.setKakaoId(p.id());
            // 이메일 동의항목을 쓰지 않으므로 카카오 회원번호로 만든 내부용 주소를 사용
            // (이메일로 기존 계정과 자동 연결하지 않음: 이메일 인증이 없는 가입과 섞이면 계정 탈취 위험)
            u.setEmail("kakao_" + p.id() + "@kakao.local");
            String name = p.nickname().trim();
            u.setName(name.length() > 50 ? name.substring(0, 50) : name);
            // 비밀번호 로그인은 불가능하게, 아무도 모르는 랜덤 값의 해시를 저장
            u.setPasswordHash(encoder.encode(UUID.randomUUID().toString()));
            return users.save(u);
        });
    }
}
