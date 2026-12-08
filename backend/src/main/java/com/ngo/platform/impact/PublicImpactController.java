package com.ngo.platform.impact;

import com.ngo.platform.impact.dto.PublicImpactMetricDto;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/public/impact")
@Tag(name = "Public — Impact", description = "Verified headline metrics for the public site")
public class PublicImpactController {

    private final ImpactMetricService service;

    public PublicImpactController(ImpactMetricService service) {
        this.service = service;
    }

    /**
     * The homepage counters.
     *
     * <p>An empty array is a correct and expected response: it means no metric has been published
     * with a source yet. The frontend hides the section rather than inventing figures, and the
     * contract here is deliberately an array rather than an object with zeroed fields, because
     * zeroes would render as "0 students supported".
     */
    @GetMapping
    @Operation(summary = "Published, sourced impact metrics in display order",
            description = "Only metrics that an editor published AND gave a source for. "
                    + "Empty until the organisation configures them.")
    public ResponseEntity<List<PublicImpactMetricDto>> metrics() {
        return ResponseEntity.ok(service.publicMetrics());
    }
}
