package com.ngo.platform.inquiry.dto;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateInquiryRequest(
        @Pattern(regexp = "NEW|IN_PROGRESS|RESPONDED|CLOSED|SPAM") String status,
        Long assignedTo,
        @Size(max = 4000) String internalNotes) {
}
