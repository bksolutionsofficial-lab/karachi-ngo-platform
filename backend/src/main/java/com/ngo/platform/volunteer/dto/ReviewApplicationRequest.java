package com.ngo.platform.volunteer.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ReviewApplicationRequest(
        @NotBlank @Pattern(regexp = "UNDER_REVIEW|APPROVED|REJECTED") String decision,
        @Size(max = 1000) String notes) {
}
