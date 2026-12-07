package com.ngo.platform.donation.dto;

import com.ngo.platform.donation.Donation;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public record DonationResponse(
        Long id,
        String referenceNumber,
        DonorResponse donor,
        Long campaignId,
        String campaignTitle,
        Long projectId,
        BigDecimal amount,
        String currency,
        String paymentMethod,
        String status,
        String transactionReference,
        LocalDate donationDate,
        Instant verifiedAt,
        Long verifiedBy,
        String rejectionReason,
        String receiptNumber,
        Instant receiptIssuedAt,
        String notes,
        Instant createdAt,
        Instant updatedAt) {

    public static DonationResponse from(Donation donation, DonorResponse donor, String campaignTitle) {
        return new DonationResponse(donation.getId(), donation.getReferenceNumber(), donor,
                donation.getCampaignId(), campaignTitle, donation.getProjectId(), donation.getAmount(),
                donation.getCurrency(), donation.getPaymentMethod().name(), donation.getStatus().name(),
                donation.getTransactionReference(), donation.getDonationDate(), donation.getVerifiedAt(),
                donation.getVerifiedBy(), donation.getRejectionReason(), donation.getReceiptNumber(),
                donation.getReceiptIssuedAt(), donation.getNotes(), donation.getCreatedAt(),
                donation.getUpdatedAt());
    }
}
