package com.christmasmarket.payment;

import java.net.http.HttpClient;
import java.time.Duration;

import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

/** 결제사 호출용 HTTP 클라이언트 (결제사가 4xx 로 거절할 때도 에러 내용을 읽을 수 있어요) */
final class PayHttp {
    private PayHttp() {}

    static RestClient create() {
        HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(client);
        factory.setReadTimeout(Duration.ofSeconds(15));
        return RestClient.builder().requestFactory(factory).build();
    }
}
