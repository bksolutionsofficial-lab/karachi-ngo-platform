package com.ngo.platform.donation.dto;

import jakarta.validation.constraints.Size;

public record VerifyDonationRequest(
        @Size(max = 300) String note) {
}
