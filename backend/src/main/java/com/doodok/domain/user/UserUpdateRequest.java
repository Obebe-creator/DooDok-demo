package com.doodok.domain.user;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

/** 내 정보 수정. 프로필 사진은 이미지 업로드를 만들 때 추가한다. */
public record UserUpdateRequest(
        @NotNull(message = "닉네임을 입력해 주세요.")
        @Pattern(
                regexp = "^[가-힣a-zA-Z0-9_]{2,12}$",
                message = "닉네임은 2~12자의 한글, 영문, 숫자, 밑줄(_)만 사용할 수 있습니다.")
        String nickname
) {
}
