package com.ngo.platform.donation;

import com.ngo.platform.common.dto.ApiMessage;
import com.ngo.platform.common.dto.PageResponse;
import com.ngo.platform.donation.dto.DonationRequest;
import com.ngo.platform.donation.dto.DonationResponse;
import com.ngo.platform.donation.dto.FinancialSummary;
import com.ngo.platform.donation.dto.RejectDonationRequest;
import com.ngo.platform.donation.dto.VerifyDonationRequest;
import com.ngo.platform.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/donations")
@Tag(name = "Admin — Donations", description = "Manual donation ledger and verification workflow")
public class DonationController {

    private final DonationService donationService;

    public DonationController(DonationService donationService) {
        this.donationService = donationService;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('VIEW_DONATION')")
    @Operation(summary = "Search donations")
    public ResponseEntity<PageResponse<DonationResponse>> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Donation.Status status,
            @RequestParam(required = false) Long campaignId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "") String sort) {
        return ResponseEntity.ok(donationService.search(q, status, campaignId, from, to, page, size, sort));
    }

    @GetMapping("/summary")
    @PreAuthorize("hasAuthority('VIEW_FINANCIALS')")
    @Operation(summary = "Verified and pending totals with monthly and method breakdowns")
    public ResponseEntity<FinancialSummary> summary() {
        return ResponseEntity.ok(donationService.summary());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('VIEW_DONATION')")
    public ResponseEntity<DonationResponse> get(@PathVariable Long id) {
        return ResponseEntity.ok(donationService.get(id));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('MANAGE_DONATIONS')")
    @Operation(summary = "Record a donation", description = "Always created in PENDING state.")
    public ResponseEntity<DonationResponse> create(@Valid @RequestBody DonationRequest request,
                                                   @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(donationService.create(request, actor));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('MANAGE_DONATIONS')")
    @Operation(summary = "Update a pending donation")
    public ResponseEntity<DonationResponse> update(@PathVariable Long id,
                                                   @Valid @RequestBody DonationRequest request,
                                                   @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(donationService.update(id, request, actor));
    }

    @PostMapping("/{id}/verify")
    @PreAuthorize("hasAuthority('MANAGE_DONATIONS')")
    @Operation(summary = "Mark a pending donation as received and verified")
    public ResponseEntity<DonationResponse> verify(@PathVariable Long id,
                                                   @Valid @RequestBody(required = false) VerifyDonationRequest request,
                                                   @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(donationService.verify(id, request == null ? null : request.note(), actor));
    }

    @PostMapping("/{id}/reject")
    @PreAuthorize("hasAuthority('MANAGE_DONATIONS')")
    @Operation(summary = "Reject a pending donation")
    public ResponseEntity<DonationResponse> reject(@PathVariable Long id,
                                                   @Valid @RequestBody RejectDonationRequest request,
                                                   @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(donationService.reject(id, request.reason(), actor));
    }

    @PostMapping("/{id}/refund")
    @PreAuthorize("hasAuthority('MANAGE_DONATIONS')")
    @Operation(summary = "Record a refund of a verified donation")
    public ResponseEntity<DonationResponse> refund(@PathVariable Long id,
                                                   @Valid @RequestBody RejectDonationRequest request,
                                                   @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(donationService.refund(id, request.reason(), actor));
    }

    @PostMapping("/{id}/receipt")
    @PreAuthorize("hasAuthority('MANAGE_DONATIONS')")
    @Operation(summary = "Issue a receipt number for a verified donation")
    public ResponseEntity<DonationResponse> issueReceipt(@PathVariable Long id,
                                                         @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(donationService.issueReceipt(id, actor));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('MANAGE_DONATIONS')")
    public ResponseEntity<ApiMessage> delete(@PathVariable Long id,
                                             @AuthenticationPrincipal UserPrincipal actor) {
        donationService.delete(id, actor);
        return ResponseEntity.ok(ApiMessage.of("Donation deleted"));
    }

    @GetMapping("/export")
    @PreAuthorize("hasAuthority('EXPORT_DONATIONS')")
    @Operation(summary = "Export donations to CSV")
    public ResponseEntity<String> export(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) Donation.Status status,
            @AuthenticationPrincipal UserPrincipal actor) {
        String csv = donationService.exportCsv(from, to, status, actor);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType("text/csv;charset=UTF-8"))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"donations.csv\"")
                .body(csv);
    }
}
