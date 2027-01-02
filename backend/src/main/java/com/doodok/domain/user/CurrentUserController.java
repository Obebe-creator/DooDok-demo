package com.doodok.domain.user;

import com.doodok.global.exception.ErrorResponse;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.security.SecurityScheme;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import jakarta.validation.Valid;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
@SecurityScheme(name = "bearerAuth", type = SecuritySchemeType.HTTP,
        scheme = "bearer", bearerFormat = "JWT")
@RequiredArgsConstructor
public class CurrentUserController {

    private final UserService userService;

    @ApiResponse(responseCode = "200", description = "현재 사용자 정보")
    @ApiResponse(responseCode = "401", description = "Access Token 누락·만료·무효",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @GetMapping("/api/users/me")
    @SecurityRequirement(name = "bearerAuth")
    public MeResponse me(@Parameter(hidden = true) @AuthenticationPrincipal User user) {
        return MeResponse.from(user);
    }

    @ApiResponse(responseCode = "200", description = "수정한 내 정보")
    @ApiResponse(responseCode = "400", description = "닉네임 형식 오류",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @ApiResponse(responseCode = "409", description = "이미 사용 중인 닉네임 (DUPLICATE_NICKNAME)",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = ErrorResponse.class)))
    @PatchMapping("/api/users/me")
    @SecurityRequirement(name = "bearerAuth")
    public MeResponse update(@Parameter(hidden = true) @AuthenticationPrincipal User user,
                             @Valid @RequestBody UserUpdateRequest request) {
        return MeResponse.from(userService.update(user.getId(), request));
    }

    /** @param hasPassword 소셜로만 가입해 비밀번호가 없으면 false */
    public record MeResponse(Long id, String email, String nickname, String profileImageUrl, boolean hasPassword,
                             Instant createdAt) {

        static MeResponse from(User user) {
            return new MeResponse(user.getId(), user.getEmail(), user.getNickname(), user.getProfileImageUrl(),
                    user.getPasswordHash() != null, user.getCreatedAt());
        }
    }
}
