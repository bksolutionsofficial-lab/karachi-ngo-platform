package com.ngo.platform.inquiry;

import com.ngo.platform.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "inquiry")
public class Inquiry extends BaseEntity {

    public enum Type { CONTACT, PARTNERSHIP, DONATION, VOLUNTEER, OTHER }
    public enum Status { NEW, IN_PROGRESS, RESPONDED, CLOSED, SPAM }

    @Column(name = "inquiry_type", nullable = false, length = 30)
    @jakarta.persistence.Enumerated(jakarta.persistence.EnumType.STRING)
    private Type inquiryType;

    @Column(name = "full_name", nullable = false, length = 160)
    private String fullName;

    @Column(nullable = false, length = 190)
    private String email;

    @Column(length = 40)
    private String phone;

    @Column(length = 160)
    private String organization;

    @Column(nullable = false, length = 200)
    private String subject;

    @Column(nullable = false, columnDefinition = "text")
    private String message;

    @Column(nullable = false, length = 20)
    @jakarta.persistence.Enumerated(jakarta.persistence.EnumType.STRING)
    private Status status = Status.NEW;

    @Column(name = "assigned_to")
    private Long assignedTo;

    @Column(name = "internal_notes", columnDefinition = "text")
    private String internalNotes;

    @Column(name = "responded_at")
    private Instant respondedAt;

    @Column(name = "ip_address", length = 45)
    private String ipAddress;

    protected Inquiry() {
    }

    public Inquiry(Type inquiryType, String fullName, String email, String subject, String message) {
        this.inquiryType = inquiryType;
        this.fullName = fullName;
        this.email = email;
        this.subject = subject;
        this.message = message;
    }

    public Type getInquiryType() { return inquiryType; }
    public String getFullName() { return fullName; }
    public String getEmail() { return email; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getOrganization() { return organization; }
    public void setOrganization(String organization) { this.organization = organization; }
    public String getSubject() { return subject; }
    public String getMessage() { return message; }
    public Status getStatus() { return status; }
    public void setStatus(Status status) { this.status = status; }
    public Long getAssignedTo() { return assignedTo; }
    public void setAssignedTo(Long assignedTo) { this.assignedTo = assignedTo; }
    public String getInternalNotes() { return internalNotes; }
    public void setInternalNotes(String internalNotes) { this.internalNotes = internalNotes; }
    public Instant getRespondedAt() { return respondedAt; }
    public void setRespondedAt(Instant respondedAt) { this.respondedAt = respondedAt; }
    public String getIpAddress() { return ipAddress; }
    public void setIpAddress(String ipAddress) { this.ipAddress = ipAddress; }
}
