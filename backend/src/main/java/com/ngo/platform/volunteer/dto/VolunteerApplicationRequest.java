package com.ngo.platform.volunteer.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record VolunteerApplicationRequest(
        @NotBlank @Size(max = 160) String fullName,
        @NotBlank @Email @Size(max = 190) String email,
        @NotBlank @Size(max = 40)
        @Pattern(regexp = "^(?=(?:\\D*\\d){7,15}\\D*$)\\+?[0-9(][0-9\\s().-]*$",
                message = "Enter a valid phone number with 7 to 15 digits") String phone,
        @Size(max = 80) String city,
        @Size(max = 120) String occupation,
        @Size(max = 60) String availability,
        @Size(max = 120) String areaOfInterest,
        @NotBlank @Size(min = 30, max = 4000, message = "Please write at least 30 characters") String motivation,
        @Size(max = 500) String skills,
        String captchaToken) {
}
