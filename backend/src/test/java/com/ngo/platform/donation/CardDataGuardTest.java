package com.ngo.platform.donation;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.ngo.platform.exception.BusinessRuleException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

/**
 * The platform records donations manually — no gateway, no cardholder data, ever.
 *
 * <p>Beyond PCI-DSS scope, a donor's card number in a notes field is a liability that outlives the
 * record it sits in. This guard is the last line of defence before persistence, so its behaviour is
 * pinned exhaustively: what it catches, and — just as importantly — what legitimate bank references
 * it must not reject.
 */
class CardDataGuardTest {

    @Nested
    @DisplayName("rejects cardholder data")
    class Rejects {

        @ParameterizedTest
        @ValueSource(strings = {
                "4111111111111111",
                "5500000000000004",
                "5500 0000 0000 0004",
                "5500-0000-0000-0004",
                "ref 4111111111111111 paid",
                "378282246310005",
        })
        @DisplayName("13–19 digit runs, grouped or not")
        void cardNumbers(String value) {
            assertThatThrownBy(() -> CardDataGuard.rejectIfPresent(value, null))
                    .isInstanceOf(BusinessRuleException.class)
                    .hasMessageContaining("card numbers");
        }

        @ParameterizedTest
        @ValueSource(strings = {"cvv 123", "CVC:456", "CVV=999", "card code 321", "cid 4455"})
        @DisplayName("security-code references")
        void securityCodes(String value) {
            assertThatThrownBy(() -> CardDataGuard.rejectIfPresent("BANK-REF-1", value))
                    .isInstanceOf(BusinessRuleException.class);
        }

        @ParameterizedTest
        @ValueSource(strings = {"exp 09/28", "expiry: 12/2027", "expires 1/29"})
        @DisplayName("expiry dates")
        void expiryDates(String value) {
            assertThatThrownBy(() -> CardDataGuard.rejectIfPresent(null, value))
                    .isInstanceOf(BusinessRuleException.class);
        }

        @Test
        @DisplayName("card data in the reference field alone is still caught")
        void referenceFieldAlone() {
            assertThat(CardDataGuard.containsCardData("4111 1111 1111 1111", "")).isTrue();
        }

        @Test
        @DisplayName("detection is case insensitive")
        void caseInsensitive() {
            assertThat(CardDataGuard.containsCardData("CVV 123", null)).isTrue();
        }
    }

    @Nested
    @DisplayName("accepts ordinary bank references")
    class Accepts {

        @ParameterizedTest
        @ValueSource(strings = {
                "IBFT-2026-000123",
                "HBL/TRX/8891234",
                "PAY-001",
                "123456789",
                "SCB-4471-2298",
                "Meezan 0091 2345 6789",
                "Cheque no. 445566",
        })
        @DisplayName("realistic reference formats pass untouched")
        void bankReferences(String value) {
            assertThatCode(() -> CardDataGuard.rejectIfPresent(value, "monthly giving"))
                    .doesNotThrowAnyException();
        }

        @Test
        void nullAndBlankFieldsAreSafe() {
            assertThatCode(() -> CardDataGuard.rejectIfPresent(null, null)).doesNotThrowAnyException();
            assertThatCode(() -> CardDataGuard.rejectIfPresent("", "   ")).doesNotThrowAnyException();
            assertThat(CardDataGuard.containsCardData()).isFalse();
        }

        @Test
        @DisplayName("a 12-digit reference is not mistaken for a card number")
        void twelveDigitsIsNotACard() {
            assertThat(CardDataGuard.containsCardData("1234 5678 9012")).isFalse();
        }
    }
}
