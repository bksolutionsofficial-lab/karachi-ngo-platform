package com.ngo.platform.volunteer.dto;

import com.ngo.platform.volunteer.Volunteer;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

public record VolunteerResponse(
        Long id,
        Long applicationId,
        String fullName,
        String email,
        String phone,
        String city,
        String areaOfInterest,
        String status,
        LocalDate joinedOn,
        BigDecimal totalHours,
        String notes) {

    public static VolunteerResponse from(Volunteer volunteer) {
        return new VolunteerResponse(volunteer.getId(), volunteer.getApplicationId(), volunteer.getFullName(),
                volunteer.getEmail(), volunteer.getPhone(), volunteer.getCity(), volunteer.getAreaOfInterest(),
                volunteer.getStatus().name(), volunteer.getJoinedOn(), volunteer.getTotalHours(),
                volunteer.getNotes());
    }

    public record UpdateRequest(
            @NotBlank @Size(max = 160) String fullName,
            @NotBlank @Email @Size(max = 190) String email,
            @Size(max = 40) String phone,
            @Size(max = 80) String city,
            @Size(max = 120) String areaOfInterest,
            @Pattern(regexp = "ACTIVE|INACTIVE|ALUMNI") String status,
            LocalDate joinedOn,
            @jakarta.validation.constraints.DecimalMin("0.0") BigDecimal totalHours,
            @Size(max = 1000) String notes) {
    }
}
