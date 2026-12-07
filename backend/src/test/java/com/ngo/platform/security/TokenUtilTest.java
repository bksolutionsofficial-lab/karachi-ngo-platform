package com.ngo.platform.security;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.HashSet;
import java.util.Set;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class TokenUtilTest {

    @Test
    @DisplayName("random tokens are URL-safe and carry 256 bits of entropy")
    void randomTokenShape() {
        String token = TokenUtil.randomToken();
        assertThat(token).matches("^[A-Za-z0-9_-]{43}$");
    }

    @Test
    @DisplayName("a large sample never repeats")
    void randomTokensAreUnique() {
        Set<String> seen = new HashSet<>();
        for (int i = 0; i < 5000; i++) {
            assertThat(seen.add(TokenUtil.randomToken())).isTrue();
        }
    }

    @Test
    void recoveryCodesAreGroupedFourByFour() {
        for (int i = 0; i < 200; i++) {
            assertThat(TokenUtil.recoveryCode()).matches("^\\d{4}-\\d{4}$");
        }
    }

    @Test
    @DisplayName("hashing is deterministic and irreversible")
    void sha256IsStable() {
        String first = TokenUtil.sha256Hex("correct horse battery staple");
        String second = TokenUtil.sha256Hex("correct horse battery staple");
        assertThat(first).isEqualTo(second).hasSize(64).matches("^[0-9a-f]+$");
        assertThat(TokenUtil.sha256Hex("correct horse battery staplE")).isNotEqualTo(first);
    }

    @Test
    void constantTimeComparisonMatchesEquality() {
        String a = TokenUtil.sha256Hex("one");
        String b = TokenUtil.sha256Hex("one");
        assertThat(TokenUtil.constantTimeEquals(a, b)).isTrue();
        assertThat(TokenUtil.constantTimeEquals(a, TokenUtil.sha256Hex("two"))).isFalse();
    }
}
