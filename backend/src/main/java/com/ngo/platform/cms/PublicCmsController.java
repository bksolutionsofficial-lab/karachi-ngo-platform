package com.ngo.platform.cms;

import com.ngo.platform.cms.dto.HomepageSectionDto;
import com.ngo.platform.cms.dto.NavigationItemDto;
import com.ngo.platform.cms.dto.PublicPageDto;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import java.time.Instant;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/public/cms")
@Tag(name = "Public — CMS", description = "Published content for the public website")
public class PublicCmsController {

    private final CmsService cmsService;

    public PublicCmsController(CmsService cmsService) {
        this.cmsService = cmsService;
    }

    @GetMapping("/pages/{slug}")
    @Operation(summary = "Read a published page by slug")
    public ResponseEntity<PublicPageDto> page(@PathVariable String slug) {
        return ResponseEntity.ok(cmsService.publicPage(slug));
    }

    public record IndexablePage(String slug, Instant updatedAt) {}

    @GetMapping("/indexable-pages")
    @Operation(summary = "Published, indexable CMS page slugs for sitemap generation")
    public List<IndexablePage> indexablePages() {
        return cmsService.publishedSlugs().stream()
                .map(entry -> new IndexablePage(entry.getKey(), entry.getValue()))
                .toList();
    }

    @GetMapping("/homepage")
    @Operation(summary = "Enabled homepage sections in display order")
    public ResponseEntity<List<HomepageSectionDto>> homepage() {
        return ResponseEntity.ok(cmsService.publicHomepageSections());
    }

    @GetMapping("/navigation")
    @Operation(summary = "Visible navigation items for a location")
    public ResponseEntity<List<NavigationItemDto>> navigation(
            @RequestParam(defaultValue = "HEADER") String location) {
        if (!List.of("HEADER", "FOOTER", "FOOTER_LEGAL", "QUICK_LINK").contains(location)) {
            return ResponseEntity.badRequest().build();
        }
        return ResponseEntity.ok(cmsService.publicNavigation(location));
    }
}

