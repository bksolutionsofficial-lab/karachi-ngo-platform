package com.ngo.platform.donation;

import com.ngo.platform.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

/**
 * A manually recorded donation.
 *
 * <p>The platform never processes card payments and never stores card data. A donation only counts
 * towards a campaign total when an authorised finance user moves it to {@link Status#VERIFIED}.
 */
@Entity
@Table(name = "donation")
public class Donation extends BaseEntity {

    public enum Status { PENDING, VERIFIED, REJECTED, REFUNDED }

    public enum PaymentMethod { BANK_TRANSFER, CASH, CHEQUE, MOBILE_WALLET, ONLINE_GATEWAY, OTHER }

    @Column(name = "reference_number", nullable = false, unique = true, length = 60)
    private String referenceNumber;

    @Column(name = "donor_id", nullable = false)
    private Long donorId;

    @Column(name = "campaign_id")
    private Long campaignId;

    @Column(name = "project_id")
    private Long projectId;

    @Column(nullable = false, precision = 14, scale = 2)
    private BigDecimal amount;

    @Column(nullable = false, length = 3)
    private String currency = "PKR";

    @Column(name = "payment_method", nullable = false, length = 40)
    @jakarta.persistence.Enumerated(jakarta.persistence.EnumType.STRING)
    private PaymentMethod paymentMethod;

    @Column(nullable = false, length = 20)
    @jakarta.persistence.Enumerated(jakarta.persistence.EnumType.STRING)
    private Status status = Status.PENDING;

    @Column(name = "transaction_reference", length = 120)
    private String transactionReference;

    @Column(name = "donation_date", nullable = false)
    private LocalDate donationDate;

    @Column(name = "verified_at")
    private Instant verifiedAt;

    @Column(name = "verified_by")
    private Long verifiedBy;

    @Column(name = "rejection_reason", length = 300)
    private String rejectionReason;

    @Column(name = "receipt_number", length = 60)
    private String receiptNumber;

    @Column(name = "receipt_issued_at")
    private Instant receiptIssuedAt;

    @Column(length = 1000)
    private String notes;

    @Column(name = "created_by")
    private Long createdBy;

    @Column(name = "updated_by")
    private Long updatedBy;

    @Column(name = "deleted_at")
    private Instant deletedAt;

    protected Donation() {
    }

    public Donation(String referenceNumber, Long donorId, BigDecimal amount, PaymentMethod paymentMethod,
                    LocalDate donationDate) {
        this.referenceNumber = referenceNumber;
        this.donorId = donorId;
        this.amount = amount;
        this.paymentMethod = paymentMethod;
        this.donationDate = donationDate;
    }

    public boolean isDeleted() { return deletedAt != null; }

    public String getReferenceNumber() { return referenceNumber; }
    public Long getDonorId() { return donorId; }
    public void setDonorId(Long donorId) { this.donorId = donorId; }
    public Long getCampaignId() { return campaignId; }
    public void setCampaignId(Long campaignId) { this.campaignId = campaignId; }
    public Long getProjectId() { return projectId; }
    public void setProjectId(Long projectId) { this.projectId = projectId; }
    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }
    public String getCurrency() { return currency; }
    public void setCurrency(String currency) { this.currency = currency; }
    public PaymentMethod getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(PaymentMethod paymentMethod) { this.paymentMethod = paymentMethod; }
    public Status getStatus() { return status; }
    public void setStatus(Status status) { this.status = status; }
    public String getTransactionReference() { return transactionReference; }
    public void setTransactionReference(String v) { this.transactionReference = v; }
    public LocalDate getDonationDate() { return donationDate; }
    public void setDonationDate(LocalDate donationDate) { this.donationDate = donationDate; }
    public Instant getVerifiedAt() { return verifiedAt; }
    public void setVerifiedAt(Instant verifiedAt) { this.verifiedAt = verifiedAt; }
    public Long getVerifiedBy() { return verifiedBy; }
    public void setVerifiedBy(Long verifiedBy) { this.verifiedBy = verifiedBy; }
    public String getRejectionReason() { return rejectionReason; }
    public void setRejectionReason(String v) { this.rejectionReason = v; }
    public String getReceiptNumber() { return receiptNumber; }
    public void setReceiptNumber(String receiptNumber) { this.receiptNumber = receiptNumber; }
    public Instant getReceiptIssuedAt() { return receiptIssuedAt; }
    public void setReceiptIssuedAt(Instant receiptIssuedAt) { this.receiptIssuedAt = receiptIssuedAt; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public Long getCreatedBy() { return createdBy; }
    public void setCreatedBy(Long createdBy) { this.createdBy = createdBy; }
    public Long getUpdatedBy() { return updatedBy; }
    public void setUpdatedBy(Long updatedBy) { this.updatedBy = updatedBy; }
    public Instant getDeletedAt() { return deletedAt; }
    public void setDeletedAt(Instant deletedAt) { this.deletedAt = deletedAt; }
}
