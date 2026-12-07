package com.ngo.platform.inquiry;

import com.ngo.platform.audit.AuditService;
import com.ngo.platform.common.dto.ApiMessage;
import com.ngo.platform.inquiry.dto.InquiryRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/public/inquiries")
@Tag(name = "Public — Inquiries")
public class PublicInquiryController {

    private final InquiryService inquiryService;

    public PublicInquiryController(InquiryService inquiryService) {
        this.inquiryService = inquiryService;
    }

    @PostMapping
    @Operation(summary = "Submit a contact or partnership inquiry",
            description = "CAPTCHA-verified and rate limited. The response never echoes stored data.")
    public ResponseEntity<ApiMessage> submit(@Valid @RequestBody InquiryRequest request,
                                             HttpServletRequest httpRequest) {
        inquiryService.submit(request, AuditService.clientIp(httpRequest));
        return ResponseEntity.ok(ApiMessage.of("Thank you. Your message has been received."));
    }
}
