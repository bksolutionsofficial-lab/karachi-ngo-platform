package com.ngo.platform.inquiry.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record InquiryRequest(
        @NotBlank @Pattern(regexp = "CONTACT|PARTNERSHIP|DONATION|VOLUNTEER|OTHER") String inquiryType,
        @NotBlank @Size(max = 160) String fullName,
        @NotBlank @Email @Size(max = 190) String email,
        @Size(max = 40)
        @Pattern(regexp = "^(?:\\s*|(?=(?:\\D*\\d){7,15}\\D*$)\\+?[0-9(][0-9\\s().-]*)$",
                message = "Enter a valid phone number with 7 to 15 digits") String phone,
        @Size(max = 160) String organization,
        @NotBlank @Size(max = 200) String subject,
        @NotBlank @Size(min = 20, max = 5000, message = "Please write at least 20 characters") String message,
        String captchaToken) {
}
