package com.christmasmarket.userdata;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

/** 계정별 저장 데이터 (찜, 장바구니, 주문, 배송지 … 항목 하나당 한 행, 값은 JSON 문자열) */
@Entity
@Table(name = "user_data",
        uniqueConstraints = @UniqueConstraint(columnNames = { "user_id", "data_key" }))
public class UserData {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "data_key", nullable = false, length = 40)
    private String dataKey;

    @Column(name = "json_value", nullable = false, length = 1_000_000)
    private String json;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt = LocalDateTime.now();

    public Long getId() { return id; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public String getDataKey() { return dataKey; }
    public void setDataKey(String dataKey) { this.dataKey = dataKey; }
    public String getJson() { return json; }
    public void setJson(String json) { this.json = json; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
