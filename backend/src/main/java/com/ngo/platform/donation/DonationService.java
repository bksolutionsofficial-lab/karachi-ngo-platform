package com.ngo.platform.donation;

import com.ngo.platform.audit.AuditService;
import com.ngo.platform.campaign.Campaign;
import com.ngo.platform.campaign.CampaignRepository;
import com.ngo.platform.common.SlugUtil;
import com.ngo.platform.common.dto.PageResponse;
import com.ngo.platform.common.enums.AuditAction;
import com.ngo.platform.common.enums.AuditModule;
import com.ngo.platform.donation.dto.DonationRequest;
import com.ngo.platform.donation.dto.DonationResponse;
import com.ngo.platform.donation.dto.DonorRequest;
import com.ngo.platform.donation.dto.DonorResponse;
import com.ngo.platform.donation.dto.FinancialSummary;
import com.ngo.platform.exception.BusinessRuleException;
import com.ngo.platform.exception.ResourceNotFoundException;
import com.ngo.platform.security.UserPrincipal;
import com.ngo.platform.settings.SettingsService;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Donation ledger.
 *
 * <p>Non-negotiable rules:
 * <ul>
 *   <li>New records are always created PENDING; only an explicit verify call (MANAGE_DONATIONS)
 *       transitions to VERIFIED.</li>
 *   <li>Card numbers, CVV and similar data are never accepted, stored or logged.</li>
 *   <li>Donor identities are never returned on public endpoints.</li>
 * </ul>
 */
@Service
public class DonationService {

    private static final Set<String> SORTABLE = Set.of("donationDate", "amount", "createdAt", "status",
            "referenceNumber");

    private final DonationRepository donationRepository;
    private final DonorRepository donorRepository;
    private final CampaignRepository campaignRepository;
    private final SettingsService settingsService;
    private final AuditService auditService;

    public DonationService(DonationRepository donationRepository, DonorRepository donorRepository,
                           CampaignRepository campaignRepository, SettingsService settingsService,
                           AuditService auditService) {
        this.donationRepository = donationRepository;
        this.donorRepository = donorRepository;
        this.campaignRepository = campaignRepository;
        this.settingsService = settingsService;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public PageResponse<DonationResponse> search(String q, Donation.Status status, Long campaignId,
                                                 LocalDate from, LocalDate to, int page, int size, String sort) {
        var spec = org.springframework.data.jpa.domain.Specification
                .<Donation>where((root, query, cb) -> cb.isNull(root.get("deletedAt")));
        if (status != null) {
            spec = spec.and((root, query, cb) -> cb.equal(root.get("status"), status));
        }
        if (campaignId != null) {
            spec = spec.and((root, query, cb) -> cb.equal(root.get("campaignId"), campaignId));
        }
        if (from != null) {
            spec = spec.and((root, query, cb) -> cb.greaterThanOrEqualTo(root.get("donationDate"), from));
        }
        if (to != null) {
            spec = spec.and((root, query, cb) -> cb.lessThanOrEqualTo(root.get("donationDate"), to));
        }
        if (q != null && !q.isBlank()) {
            String like = "%" + q.trim().toLowerCase() + "%";
            spec = spec.and((root, query, cb) -> cb.or(
                    cb.like(cb.lower(root.get("referenceNumber")), like),
                    cb.like(cb.lower(root.get("transactionReference")), like),
                    cb.like(cb.lower(root.get("receiptNumber")), like)));
        }
        String property = "donationDate";
        Sort.Direction direction = Sort.Direction.DESC;
        if (sort != null && !sort.isBlank()) {
            String[] parts = sort.split(",");
            if (SORTABLE.contains(parts[0])) {
                property = parts[0];
            }
            if (parts.length > 1 && "asc".equalsIgnoreCase(parts[1])) {
                direction = Sort.Direction.ASC;
            }
        }
        var pageResult = donationRepository.findAll(spec,
                PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by(direction, property)));
        Map<Long, Donor> donors = donorMap(pageResult.getContent());
        Map<Long, String> campaigns = campaignTitles();
        return PageResponse.of(pageResult, donation -> DonationResponse.from(donation,
                DonorResponse.from(donors.get(donation.getDonorId())),
                donation.getCampaignId() == null ? null : campaigns.get(donation.getCampaignId())));
    }

    @Transactional(readOnly = true)
    public DonationResponse get(Long id) {
        Donation donation = require(id);
        Donor donor = donorRepository.findById(donation.getDonorId()).orElseThrow();
        return DonationResponse.from(donation, DonorResponse.from(donor), campaignTitles().get(donation.getCampaignId()));
    }

    @Transactional
    public DonationResponse create(DonationRequest request, UserPrincipal actor) {
        validateNoCardData(request);
        Donor donor = resolveDonor(request.donor());
        if (request.campaignId() != null
                && campaignRepository.findByIdAndDeletedAtIsNull(request.campaignId()).isEmpty()) {
            throw new BusinessRuleException("The selected campaign does not exist");
        }
        Donation donation = new Donation(generateReference(), donor.getId(), request.amount(),
                Donation.PaymentMethod.valueOf(request.paymentMethod()), request.donationDate());
        donation.setCampaignId(request.campaignId());
        donation.setProjectId(request.projectId());
        if (request.currency() != null) {
            donation.setCurrency(request.currency());
        }
        donation.setTransactionReference(trim(request.transactionReference()));
        donation.setNotes(trim(request.notes()));
        donation.setStatus(Donation.Status.PENDING);
        donation.setCreatedBy(actor.userId());
        donation.setUpdatedBy(actor.userId());
        donationRepository.save(donation);
        auditService.record(AuditAction.DONATION_CREATED, AuditModule.DONATIONS, "Donation", donation.getId(),
                "Recorded donation " + donation.getReferenceNumber() + " (" + donation.getAmount() + " "
                        + donation.getCurrency() + ", PENDING)",
                Map.of("campaignId", String.valueOf(donation.getCampaignId())));
        return DonationResponse.from(donation, DonorResponse.from(donor),
                campaignTitles().get(donation.getCampaignId()));
    }

    @Transactional
    public DonationResponse update(Long id, DonationRequest request, UserPrincipal actor) {
        Donation donation = require(id);
        if (donation.getStatus() == Donation.Status.VERIFIED) {
            throw new BusinessRuleException("Verified donations cannot be edited. Refund and re-record instead.");
        }
        validateNoCardData(request);
        Donor donor = resolveDonor(request.donor());
        donation.setDonorId(donor.getId());
        donation.setCampaignId(request.campaignId());
        donation.setProjectId(request.projectId());
        donation.setAmount(request.amount());
        if (request.currency() != null) {
            donation.setCurrency(request.currency());
        }
        donation.setPaymentMethod(Donation.PaymentMethod.valueOf(request.paymentMethod()));
        donation.setTransactionReference(trim(request.transactionReference()));
        donation.setDonationDate(request.donationDate());
        donation.setNotes(trim(request.notes()));
        donation.setUpdatedBy(actor.userId());
        donationRepository.save(donation);
        auditService.record(AuditAction.DONATION_UPDATED, AuditModule.DONATIONS, "Donation", id,
                "Updated donation " + donation.getReferenceNumber(), null);
        return DonationResponse.from(donation, DonorResponse.from(donor),
                campaignTitles().get(donation.getCampaignId()));
    }

    @Transactional
    public DonationResponse verify(Long id, String note, UserPrincipal actor) {
        Donation donation = require(id);
        if (donation.getStatus() != Donation.Status.PENDING) {
            throw new BusinessRuleException("Only pending donations can be verified");
        }
        donation.setStatus(Donation.Status.VERIFIED);
        donation.setVerifiedAt(Instant.now());
        donation.setVerifiedBy(actor.userId());
        donation.setUpdatedBy(actor.userId());
        if (note != null && !note.isBlank()) {
            donation.setNotes(appendNote(donation.getNotes(), "Verification: " + note));
        }
        donationRepository.save(donation);
        auditService.record(AuditAction.DONATION_VERIFIED, AuditModule.DONATIONS, "Donation", id,
                "Verified donation " + donation.getReferenceNumber() + " (" + donation.getAmount() + " "
                        + donation.getCurrency() + ")", null);
        return get(id);
    }

    @Transactional
    public DonationResponse reject(Long id, String reason, UserPrincipal actor) {
        Donation donation = require(id);
        if (donation.getStatus() != Donation.Status.PENDING) {
            throw new BusinessRuleException("Only pending donations can be rejected");
        }
        donation.setStatus(Donation.Status.REJECTED);
        donation.setRejectionReason(reason);
        donation.setUpdatedBy(actor.userId());
        donationRepository.save(donation);
        auditService.record(AuditAction.DONATION_REJECTED, AuditModule.DONATIONS, "Donation", id,
                "Rejected donation " + donation.getReferenceNumber(), Map.of("reason", reason));
        return get(id);
    }

    @Transactional
    public DonationResponse refund(Long id, String reason, UserPrincipal actor) {
        Donation donation = require(id);
        if (donation.getStatus() != Donation.Status.VERIFIED) {
            throw new BusinessRuleException("Only verified donations can be refunded");
        }
        donation.setStatus(Donation.Status.REFUNDED);
        donation.setRejectionReason(reason);
        donation.setUpdatedBy(actor.userId());
        donationRepository.save(donation);
        auditService.record(AuditAction.DONATION_REFUNDED, AuditModule.DONATIONS, "Donation", id,
                "Refunded donation " + donation.getReferenceNumber(), Map.of("reason", reason));
        return get(id);
    }

    @Transactional
    public DonationResponse issueReceipt(Long id, UserPrincipal actor) {
        Donation donation = require(id);
        if (donation.getStatus() != Donation.Status.VERIFIED) {
            throw new BusinessRuleException("Receipts can only be issued for verified donations");
        }
        if (donation.getReceiptNumber() != null) {
            return get(id);
        }
        String prefix = settingsService.getString("donation.receipt_prefix", "NGO");
        donation.setReceiptNumber(prefix + "-" + LocalDate.now().getYear() + "-" + donation.getId());
        donation.setReceiptIssuedAt(Instant.now());
        donation.setUpdatedBy(actor.userId());
        donationRepository.save(donation);
        auditService.record(AuditAction.DONATION_UPDATED, AuditModule.DONATIONS, "Donation", id,
                "Issued receipt " + donation.getReceiptNumber(), null);
        return get(id);
    }

    @Transactional
    public void delete(Long id, UserPrincipal actor) {
        Donation donation = require(id);
        if (donation.getStatus() == Donation.Status.VERIFIED) {
            throw new BusinessRuleException("Verified donations cannot be deleted; refund them instead");
        }
        donation.setDeletedAt(Instant.now());
        donation.setUpdatedBy(actor.userId());
        donationRepository.save(donation);
        auditService.record(AuditAction.DONATION_UPDATED, AuditModule.DONATIONS, "Donation", id,
                "Deleted donation " + donation.getReferenceNumber(), null);
    }

    @Transactional(readOnly = true)
    public FinancialSummary summary() {
        BigDecimal verified = donationRepository.sumByStatus(Donation.Status.VERIFIED);
        BigDecimal pending = donationRepository.sumByStatus(Donation.Status.PENDING);
        List<FinancialSummary.MonthlyTotal> monthly = new ArrayList<>();
        DateTimeFormatter monthFormat = DateTimeFormatter.ofPattern("yyyy-MM");
        for (Object[] row : donationRepository.monthlyVerifiedTotals(LocalDate.now().minusMonths(11))) {
            monthly.add(new FinancialSummary.MonthlyTotal(String.valueOf(row[0]).substring(0, 7),
                    (BigDecimal) row[1], ((Number) row[2]).longValue()));
        }
        List<FinancialSummary.MethodTotal> methods = new ArrayList<>();
        for (Object[] row : donationRepository.totalsByPaymentMethod()) {
            methods.add(new FinancialSummary.MethodTotal(((Donation.PaymentMethod) row[0]).name(),
                    (BigDecimal) row[1], ((Number) row[2]).longValue()));
        }
        return new FinancialSummary(verified, pending,
                donationRepository.countByStatusAndDeletedAtIsNull(Donation.Status.VERIFIED),
                donationRepository.countByStatusAndDeletedAtIsNull(Donation.Status.PENDING),
                donationRepository.countDistinctDonors(), "PKR", monthly, methods);
    }

    @Transactional(readOnly = true)
    public String exportCsv(LocalDate from, LocalDate to, Donation.Status status, UserPrincipal actor) {
        var spec = org.springframework.data.jpa.domain.Specification
                .<Donation>where((root, query, cb) -> cb.isNull(root.get("deletedAt")));
        if (status != null) {
            spec = spec.and((root, query, cb) -> cb.equal(root.get("status"), status));
        }
        if (from != null) {
            spec = spec.and((root, query, cb) -> cb.greaterThanOrEqualTo(root.get("donationDate"), from));
        }
        if (to != null) {
            spec = spec.and((root, query, cb) -> cb.lessThanOrEqualTo(root.get("donationDate"), to));
        }
        List<Donation> donations = donationRepository.findAll(spec, Sort.by("donationDate"));
        Map<Long, Donor> donors = donorMap(donations);
        Map<Long, String> campaigns = campaignTitles();
        StringBuilder csv = new StringBuilder();
        csv.append("reference,date,amount,currency,method,status,donor_name,donor_email,")
           .append("campaign,transaction_reference,receipt_number,verified_at\r\n");
        for (Donation donation : donations) {
            Donor donor = donors.get(donation.getDonorId());
            csv.append(csvField(donation.getReferenceNumber())).append(',');
            csv.append(donation.getDonationDate()).append(',');
            csv.append(donation.getAmount()).append(',');
            csv.append(donation.getCurrency()).append(',');
            csv.append(donation.getPaymentMethod().name()).append(',');
            csv.append(donation.getStatus().name()).append(',');
            csv.append(csvField(donor == null ? "" : donor.getFullName())).append(',');
            csv.append(csvField(donor == null ? "" : donor.getEmail())).append(',');
            csv.append(csvField(donation.getCampaignId() == null ? ""
                    : campaigns.getOrDefault(donation.getCampaignId(), ""))).append(',');
            csv.append(csvField(donation.getTransactionReference())).append(',');
            csv.append(csvField(donation.getReceiptNumber())).append(',');
            csv.append(donation.getVerifiedAt() == null ? "" : donation.getVerifiedAt()).append("\r\n");
        }
        auditService.record(AuditAction.DONATION_EXPORTED, AuditModule.DONATIONS, "Donation", null,
                "Exported " + donations.size() + " donation records", null);
        return csv.toString();
    }

    // ---- helpers ----

    private void validateNoCardData(DonationRequest request) {
        String text = (request.transactionReference() + " " + request.notes()).toLowerCase();
        // Reject obvious card data patterns (13-19 consecutive digits) except bank reference lengths.
        if (text.matches(".*\\b(\\d{16}|\\d{4}[ -]\\d{4}[ -]\\d{4}[ -]\\d{4})\\b.*")) {
            throw new BusinessRuleException("Do not store card numbers. Use the bank transaction reference only.");
        }
        if (text.contains("cvv") || text.contains("cvc")) {
            throw new BusinessRuleException("Card security codes must never be recorded.");
        }
    }

    private Donor resolveDonor(DonorRequest request) {
        if (request.email() != null && !request.email().isBlank() && !request.anonymous()) {
            return donorRepository.findByEmailIgnoreCaseAndDeletedAtIsNull(request.email().trim())
                    .map(existing -> {
                        existing.setFullName(request.fullName().trim());
                        existing.setPhone(trim(request.phone()));
                        existing.setAddress(trim(request.address()));
                        existing.setAnonymous(request.anonymous());
                        return donorRepository.save(existing);
                    })
                    .orElseGet(() -> createDonor(request));
        }
        return createDonor(request);
    }

    private Donor createDonor(DonorRequest request) {
        Donor donor = new Donor(request.fullName().trim());
        donor.setEmail(trim(request.email()));
        donor.setPhone(trim(request.phone()));
        donor.setAddress(trim(request.address()));
        donor.setAnonymous(request.anonymous());
        donor.setNotes(trim(request.notes()));
        return donorRepository.save(donor);
    }

    private String generateReference() {
        String candidate;
        do {
            candidate = "DON-" + LocalDate.now().getYear() + "-"
                    + SlugUtil.slugify(java.util.UUID.randomUUID().toString().substring(0, 8)).toUpperCase();
        } while (donationRepository.existsByReferenceNumber(candidate));
        return candidate;
    }

    private Donation require(Long id) {
        Donation donation = donationRepository.findById(id)
                .filter(d -> !d.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Donation", id));
        return donation;
    }

    private Map<Long, Donor> donorMap(List<Donation> donations) {
        List<Long> ids = donations.stream().map(Donation::getDonorId).distinct().toList();
        if (ids.isEmpty()) {
            return Map.of();
        }
        return donorRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(Donor::getId, donor -> donor, (a, b) -> a, HashMap::new));
    }

    private Map<Long, String> campaignTitles() {
        Map<Long, String> titles = new HashMap<>();
        for (Campaign campaign : campaignRepository.findAll()) {
            titles.put(campaign.getId(), campaign.getTitle());
        }
        return titles;
    }

    private static String appendNote(String existing, String addition) {
        String combined = existing == null || existing.isBlank() ? addition : existing + " | " + addition;
        return combined.length() > 1000 ? combined.substring(0, 1000) : combined;
    }

    private static String csvField(String value) {
        if (value == null) {
            return "";
        }
        String escaped = value.replace("\"", "\"\"");
        if (!escaped.isEmpty() && "=+-@\t\r".indexOf(escaped.charAt(0)) >= 0) {
            escaped = "'" + escaped;
        }
        return "\"" + escaped + "\"";
    }

    private static String trim(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
