package com.peerup.backend.auth;

import java.util.List;
import java.util.Optional;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<UserEntity, String> {
    Optional<UserEntity> findByEmail(String email);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<UserEntity> findOneByEmail(String email);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<UserEntity> findByResetHash(String resetHash);

    boolean existsByEmail(String email);
    boolean existsByRole(Role role);
    List<UserEntity> findAllByOrderByCreatedAtDesc();
    List<UserEntity> findByRoleInAndActiveTrue(List<Role> roles);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select user from UserEntity user where user.id = :id")
    Optional<UserEntity> findForReview(@Param("id") String id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select user from UserEntity user where user.id = :id")
    Optional<UserEntity> findForScheduling(@Param("id") String id);
}
