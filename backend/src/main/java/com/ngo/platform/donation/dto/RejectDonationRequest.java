package com.ngo.platform.donation.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RejectDonationRequest(@NotBlank @Size(max = 300) String reason) {
}
