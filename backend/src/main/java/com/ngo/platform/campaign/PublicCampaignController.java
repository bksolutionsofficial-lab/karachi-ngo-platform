package com.ngo.platform.campaign;

import com.ngo.platform.campaign.dto.CampaignResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/public/campaigns")
@Tag(name = "Public — Campaigns")
public class PublicCampaignController {

    private final CampaignService campaignService;

    public PublicCampaignController(CampaignService campaignService) {
        this.campaignService = campaignService;
    }

    @GetMapping
    @Operation(summary = "Published campaigns", description = "Only verified donations are counted in raisedAmount.")
    public ResponseEntity<List<CampaignResponse>> list() {
        return ResponseEntity.ok(campaignService.publicList());
    }

    @GetMapping("/{slug}")
    @Operation(summary = "A published campaign by slug")
    public ResponseEntity<CampaignResponse> detail(@PathVariable String slug) {
        return ResponseEntity.ok(campaignService.publicDetail(slug));
    }
}
