package com.christmasmarket.userdata;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface UserDataRepository extends JpaRepository<UserData, Long> {
    List<UserData> findByUserId(Long userId);

    Optional<UserData> findByUserIdAndDataKey(Long userId, String dataKey);
}
