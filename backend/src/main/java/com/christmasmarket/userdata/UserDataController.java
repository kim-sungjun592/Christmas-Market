package com.christmasmarket.userdata;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.christmasmarket.auth.SessionAuth;
import com.fasterxml.jackson.databind.JsonNode;

import jakarta.servlet.http.HttpServletRequest;

/** 로그인한 내 데이터만 읽고 쓸 수 있음 (사용자 ID는 세션에서만 가져옴) */
@RestController
@RequestMapping("/api/users/me/data")
public class UserDataController {

    /** 값이 null/배열/객체 무엇이든 {"value": ...} 로 감싸서 주고받음 */
    public record DataRequest(JsonNode value) {}

    private final UserDataService data;
    private final SessionAuth session;

    public UserDataController(UserDataService data, SessionAuth session) {
        this.data = data;
        this.session = session;
    }

    /** 내 데이터 전체: { "cm_wish": [...], "cm_cart": [...], ... } */
    @GetMapping
    public Map<String, JsonNode> all(HttpServletRequest req) {
        return data.all(session.requireUserId(req));
    }

    @PutMapping("/{key}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void put(@PathVariable("key") String key, @RequestBody DataRequest body,
            HttpServletRequest req) {
        data.put(session.requireUserId(req), key, body.value());
    }
}
