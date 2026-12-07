package com.ngo.platform.inquiry;

import com.ngo.platform.common.dto.PageResponse;
import com.ngo.platform.inquiry.dto.InquiryResponse;
import com.ngo.platform.inquiry.dto.UpdateInquiryRequest;
import com.ngo.platform.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/inquiries")
@Tag(name = "Admin — Inquiries", description = "Contact and partnership inquiries")
public class InquiryController {

    private final InquiryService inquiryService;

    public InquiryController(InquiryService inquiryService) {
        this.inquiryService = inquiryService;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('VIEW_INQUIRY')")
    @Operation(summary = "Search inquiries")
    public ResponseEntity<PageResponse<InquiryResponse>> list(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(inquiryService.list(status, type, q, page, size));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('VIEW_INQUIRY')")
    public ResponseEntity<InquiryResponse> get(@PathVariable Long id) {
        return ResponseEntity.ok(inquiryService.get(id));
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasAuthority('MANAGE_INQUIRY')")
    @Operation(summary = "Update status, assignment or internal notes")
    public ResponseEntity<InquiryResponse> update(@PathVariable Long id,
                                                  @Valid @RequestBody UpdateInquiryRequest request,
                                                  @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(inquiryService.update(id, request, actor));
    }
}
