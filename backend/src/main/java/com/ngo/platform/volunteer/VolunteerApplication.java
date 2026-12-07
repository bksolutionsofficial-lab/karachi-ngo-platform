package com.ngo.platform.volunteer;

import com.ngo.platform.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "volunteer_application")
public class VolunteerApplication extends BaseEntity {

    /**
     * Application lifecycle.
     *
     * <p>A decision is terminal: once approved or declined the application is closed, and a
     * withdrawn application cannot be reopened. Only approval creates a {@link Volunteer}.
     */
    public enum Status {
        PENDING,
        UNDER_REVIEW,
        APPROVED,
        REJECTED,
        WITHDRAWN;

        /** True once the committee has recorded a final decision. */
        public boolean isDecided() {
            return this == APPROVED || this == REJECTED;
        }

        /** True when this status brings a volunteer record into existence. */
        public boolean createsVolunteer() {
            return this == APPROVED;
        }

        /** True while a decision can still be recorded. */
        public boolean isReviewable() {
            return this == PENDING || this == UNDER_REVIEW;
        }
    }

    @Column(name = "full_name", nullable = false, length = 160)
    private String fullName;

    @Column(nullable = false, length = 190)
    private String email;

    @Column(nullable = false, length = 40)
    private String phone;

    @Column(length = 80)
    private String city;

    @Column(length = 120)
    private String occupation;

    @Column(length = 60)
    private String availability;

    @Column(name = "area_of_interest", length = 120)
    private String areaOfInterest;

    @Column(nullable = false, columnDefinition = "text")
    private String motivation;

    @Column(length = 500)
    private String skills;

    @Column(nullable = false, length = 20)
    @jakarta.persistence.Enumerated(jakarta.persistence.EnumType.STRING)
    private Status status = Status.PENDING;

    @Column(name = "reviewed_by")
    private Long reviewedBy;

    @Column(name = "reviewed_at")
    private Instant reviewedAt;

    @Column(name = "review_notes", length = 1000)
    private String reviewNotes;

    @Column(name = "volunteer_id")
    private Long volunteerId;

    protected VolunteerApplication() {
    }

    public VolunteerApplication(String fullName, String email, String phone, String motivation) {
        this.fullName = fullName;
        this.email = email;
        this.phone = phone;
        this.motivation = motivation;
    }

    public String getFullName() { return fullName; }
    public String getEmail() { return email; }
    public String getPhone() { return phone; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public String getOccupation() { return occupation; }
    public void setOccupation(String occupation) { this.occupation = occupation; }
    public String getAvailability() { return availability; }
    public void setAvailability(String availability) { this.availability = availability; }
    public String getAreaOfInterest() { return areaOfInterest; }
    public void setAreaOfInterest(String areaOfInterest) { this.areaOfInterest = areaOfInterest; }
    public String getMotivation() { return motivation; }
    public String getSkills() { return skills; }
    public void setSkills(String skills) { this.skills = skills; }
    public Status getStatus() { return status; }
    public void setStatus(Status status) { this.status = status; }
    public Long getReviewedBy() { return reviewedBy; }
    public void setReviewedBy(Long reviewedBy) { this.reviewedBy = reviewedBy; }
    public Instant getReviewedAt() { return reviewedAt; }
    public void setReviewedAt(Instant reviewedAt) { this.reviewedAt = reviewedAt; }
    public String getReviewNotes() { return reviewNotes; }
    public void setReviewNotes(String reviewNotes) { this.reviewNotes = reviewNotes; }
    public Long getVolunteerId() { return volunteerId; }
    public void setVolunteerId(Long volunteerId) { this.volunteerId = volunteerId; }
}
