package com.doodok.domain.user;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmailAndDeletedAtIsNull(String email);

    Optional<User> findByIdAndDeletedAtIsNull(Long id);

    // BCrypt 연산 중 변경된 비밀번호는 거부한다. 엔티티 캐시 대신 DB에서 조건을 다시 검사한다.
    @Query(value = """
            SELECT id FROM users WHERE id = ?1 AND deleted_at IS NULL AND password_hash = ?2
            FOR SHARE
            """, nativeQuery = true)
    Optional<Long> lockForLogin(Long id, String passwordHash);

    @Query(value = """
            SELECT id FROM users WHERE id = ?1 AND deleted_at IS NULL AND password_hash IS NOT DISTINCT FROM ?2
            FOR UPDATE
            """, nativeQuery = true)
    Optional<Long> lockForPasswordChange(Long id, String passwordHash);

    // 토큰 행은 잠그지 않는다. 회원 잠금을 얻은 다음 별도 DELETE로 아직 유효한 토큰만 소비한다.
    @Query(value = """
            SELECT u.* FROM users u JOIN refresh_tokens t ON t.user_id = u.id
            WHERE t.token_hash = ?1 AND t.expires_at > CURRENT_TIMESTAMP AND u.deleted_at IS NULL
            FOR SHARE OF u
            """, nativeQuery = true)
    Optional<User> lockForRefresh(String tokenHash);

    @Query(value = "SELECT * FROM users WHERE email = ?1 AND deleted_at IS NULL FOR SHARE", nativeQuery = true)
    Optional<User> lockForSocialLogin(String email);

    /** 탈퇴하지 않은 회원 중 같은 이메일이 있는지 */
    boolean existsByEmailAndDeletedAtIsNull(String email);

    /** 탈퇴하지 않은 회원 중 같은 닉네임이 있는지 */
    boolean existsByNicknameAndDeletedAtIsNull(String nickname);
}
