package com.doodok.domain.user;

import com.doodok.global.exception.BusinessException;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;

    @Transactional
    public User update(Long userId, UserUpdateRequest request) {
        // 인증 필터가 넣어 준 User는 다른 영속성 컨텍스트에서 읽은 것이라 다시 읽는다.
        User user = userRepository.findByIdAndDeletedAtIsNull(userId).orElseThrow();
        if (request.nickname().equals(user.getNickname())) {
            return user;
        }
        if (userRepository.existsByNicknameAndDeletedAtIsNull(request.nickname())) {
            throw new BusinessException(UserErrorCode.DUPLICATE_NICKNAME);
        }
        user.changeNickname(request.nickname());
        // 검사와 저장 사이에 같은 닉네임을 먼저 가져가면 유니크 인덱스가 막는다. 바꾸는 값은 닉네임뿐이다.
        try {
            userRepository.saveAndFlush(user);
        } catch (DataIntegrityViolationException e) {
            throw new BusinessException(UserErrorCode.DUPLICATE_NICKNAME);
        }
        return user;
    }
}
