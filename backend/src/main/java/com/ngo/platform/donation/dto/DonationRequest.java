package com.ngo.platform.donation.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Donation entry. Status is deliberately absent: new donations always start PENDING, and a
 * separate verify endpoint (with MANAGE_DONATIONS) is the only way to mark money as received.
 */
public record DonationRequest(
        @NotNull @Valid DonorRequest donor,
        Long campaignId,
        Long projectId,
        @NotNull @DecimalMin(value = "1.0", message = "Amount must be at least 1") BigDecimal amount,
        @Pattern(regexp = "[A-Z]{3}") String currency,
        @NotBlank @Pattern(regexp = "BANK_TRANSFER|CASH|CHEQUE|MOBILE_WALLET|ONLINE_GATEWAY|OTHER")
        String paymentMethod,
        @Size(max = 120) String transactionReference,
        @NotNull LocalDate donationDate,
        @Size(max = 1000) String notes) {
}
