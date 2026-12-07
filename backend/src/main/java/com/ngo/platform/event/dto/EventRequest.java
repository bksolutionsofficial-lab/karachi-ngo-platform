package com.ngo.platform.event.dto;

import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.time.Instant;

public record EventRequest(
        @NotBlank @Size(max = 250) String title,
        String descriptionHtml,
        Long coverImageId,
        @Size(max = 200) String locationName,
        @Size(max = 300) String address,
        @NotNull Instant startsAt,
        Instant endsAt,
        @Size(max = 300) String registrationUrl,
        @Positive Integer capacity,
        @Pattern(regexp = "DRAFT|PUBLISHED|CANCELLED|COMPLETED") String status,
        boolean featured,
        @Size(max = 200) String seoTitle,
        @Size(max = 320) String seoDescription) {
}
