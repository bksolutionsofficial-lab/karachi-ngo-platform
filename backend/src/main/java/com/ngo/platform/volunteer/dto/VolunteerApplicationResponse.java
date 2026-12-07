package com.ngo.platform.volunteer.dto;

import com.ngo.platform.volunteer.VolunteerApplication;
import java.time.Instant;

public record VolunteerApplicationResponse(
        Long id,
        String fullName,
        String email,
        String phone,
        String city,
        String occupation,
        String availability,
        String areaOfInterest,
        String motivation,
        String skills,
        String status,
        Long reviewedBy,
        Instant reviewedAt,
        String reviewNotes,
        Long volunteerId,
        Instant createdAt) {

    public static VolunteerApplicationResponse from(VolunteerApplication application) {
        return new VolunteerApplicationResponse(application.getId(), application.getFullName(),
                application.getEmail(), application.getPhone(), application.getCity(),
                application.getOccupation(), application.getAvailability(), application.getAreaOfInterest(),
                application.getMotivation(), application.getSkills(), application.getStatus().name(),
                application.getReviewedBy(), application.getReviewedAt(), application.getReviewNotes(),
                application.getVolunteerId(), application.getCreatedAt());
    }
}
