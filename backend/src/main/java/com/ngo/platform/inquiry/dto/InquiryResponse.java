package com.ngo.platform.inquiry.dto;

import com.ngo.platform.inquiry.Inquiry;
import java.time.Instant;

public record InquiryResponse(
        Long id,
        String inquiryType,
        String fullName,
        String email,
        String phone,
        String organization,
        String subject,
        String message,
        String status,
        Long assignedTo,
        String internalNotes,
        Instant respondedAt,
        String ipAddress,
        Instant createdAt,
        Instant updatedAt) {

    public static InquiryResponse from(Inquiry inquiry) {
        return new InquiryResponse(inquiry.getId(), inquiry.getInquiryType().name(), inquiry.getFullName(),
                inquiry.getEmail(), inquiry.getPhone(), inquiry.getOrganization(), inquiry.getSubject(),
                inquiry.getMessage(), inquiry.getStatus().name(), inquiry.getAssignedTo(),
                inquiry.getInternalNotes(), inquiry.getRespondedAt(), inquiry.getIpAddress(),
                inquiry.getCreatedAt(), inquiry.getUpdatedAt());
    }
}
