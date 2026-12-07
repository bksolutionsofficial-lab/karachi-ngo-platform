package com.ngo.platform.donation.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record DonorRequest(
        @NotBlank @Size(max = 160) String fullName,
        @Email @Size(max = 190) String email,
        @Size(max = 40) String phone,
        @Size(max = 300) String address,
        boolean anonymous,
        @Size(max = 1000) String notes) {
}
