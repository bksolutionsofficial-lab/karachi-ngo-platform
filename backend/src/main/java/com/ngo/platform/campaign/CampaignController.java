package com.ngo.platform.campaign;

import com.ngo.platform.campaign.dto.CampaignRequest;
import com.ngo.platform.campaign.dto.CampaignResponse;
import com.ngo.platform.common.ContentQuery;
import com.ngo.platform.common.dto.ApiMessage;
import com.ngo.platform.common.dto.PageResponse;
import com.ngo.platform.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.Set;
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
@RequestMapping("/api/v1/admin/campaigns")
@Tag(name = "Admin — Campaigns", description = "Fundraising campaign management")
public class CampaignController {

    private static final Set<String> SORTABLE = Set.of("title", "createdAt", "updatedAt", "endDate", "goalAmount");

    private final CampaignService campaignService;

    public CampaignController(CampaignService campaignService) {
        this.campaignService = campaignService;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('VIEW_CAMPAIGN')")
    @Operation(summary = "Search campaigns", description = "raisedAmount counts VERIFIED donations only")
    public ResponseEntity<PageResponse<CampaignResponse>> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "") String sort) {
        return ResponseEntity.ok(campaignService.search(
                ContentQuery.of(q, status, null, page, size, sort, SORTABLE)));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('VIEW_CAMPAIGN')")
    public ResponseEntity<CampaignResponse> get(@PathVariable Long id) {
        return ResponseEntity.ok(campaignService.get(id));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('MANAGE_CAMPAIGN')")
    public ResponseEntity<CampaignResponse> create(@Valid @RequestBody CampaignRequest request,
                                                   @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(campaignService.create(request, actor));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('MANAGE_CAMPAIGN')")
    public ResponseEntity<CampaignResponse> update(@PathVariable Long id,
                                                   @Valid @RequestBody CampaignRequest request,
                                                   @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(campaignService.update(id, request, actor));
    }

    @PostMapping("/{id}/publish")
    @PreAuthorize("hasAuthority('PUBLISH_CAMPAIGN')")
    public ResponseEntity<CampaignResponse> publish(@PathVariable Long id,
                                                    @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(campaignService.publish(id, true, actor));
    }

    @PostMapping("/{id}/unpublish")
    @PreAuthorize("hasAuthority('PUBLISH_CAMPAIGN')")
    public ResponseEntity<CampaignResponse> unpublish(@PathVariable Long id,
                                                      @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(campaignService.publish(id, false, actor));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('MANAGE_CAMPAIGN')")
    public ResponseEntity<ApiMessage> delete(@PathVariable Long id,
                                             @AuthenticationPrincipal UserPrincipal actor) {
        campaignService.delete(id, actor);
        return ResponseEntity.ok(ApiMessage.of("Campaign deleted"));
    }
}
