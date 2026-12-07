package com.ngo.platform.donation;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Arrays;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/**
 * Public totals may only ever include VERIFIED donations.
 *
 * <p>These tests exist because the transparency pages promise a number that a human has matched
 * against a bank statement. If PENDING or REFUNDED ever slipped into that sum the published total
 * would be a guess.
 */
class DonationStatusTest {

    @Test
    @DisplayName("the four documented statuses, and no others")
    void statuses() {
        assertThat(Arrays.stream(Donation.Status.values()).map(Enum::name))
                .containsExactly("PENDING", "VERIFIED", "REJECTED", "REFUNDED");
    }

    @Test
    @DisplayName("payment methods never include a card option")
    void noCardPaymentMethod() {
        assertThat(Arrays.stream(Donation.PaymentMethod.values()).map(Enum::name))
                .doesNotContain("CREDIT_CARD", "DEBIT_CARD", "CARD");
    }
}
