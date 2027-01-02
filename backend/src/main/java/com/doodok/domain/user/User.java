package com.doodok.domain.user;

import com.doodok.global.entity.BaseTimeEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.DynamicUpdate;

/**
 * 회원. 탈퇴는 deleted_at으로 소프트 삭제한다. (거래·채팅 기록에서 상대방 정보가 사라지지 않도록)
 * 스키마: db/migration/V2__create_users.sql
 *
 * <p>바뀐 컬럼만 저장한다(DynamicUpdate). 전체를 쓰면 닉네임 저장이 그사이 바뀐 비밀번호를 이전 값으로 되돌릴 수 있다.
 */
@Entity
@DynamicUpdate
@Table(name = "users")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class User extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String email;

    /** 소셜로만 가입한 회원은 null이다. */
    private String passwordHash;

    @Column(nullable = false, length = 12)
    private String nickname;

    @Column(length = 500)
    private String profileImageUrl;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private UserRole role;

    private Instant deletedAt;

    private User(String email, String passwordHash, String nickname, UserRole role) {
        this.email = email;
        this.passwordHash = passwordHash;
        this.nickname = nickname;
        this.role = role;
    }

    /** 일반 회원 가입. email은 정규화(소문자)된 값, passwordHash는 인코딩된 값을 받는다. */
    public static User create(String email, String passwordHash, String nickname) {
        return new User(email, passwordHash, nickname, UserRole.USER);
    }

    /** 소셜 로그인으로 가입. 비밀번호가 없어 이메일·비밀번호로는 로그인할 수 없다. */
    public static User createSocial(String email, String nickname) {
        return new User(email, null, nickname, UserRole.USER);
    }

    public void changeNickname(String nickname) {
        this.nickname = nickname;
    }

    /** passwordHash는 인코딩된 값을 받는다. */
    public void changePassword(String passwordHash) {
        this.passwordHash = passwordHash;
    }
}
