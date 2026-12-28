package com.ngo.platform.cms;

import com.ngo.platform.cms.dto.HomepageSectionDto;
import com.ngo.platform.cms.dto.NavigationItemDto;
import com.ngo.platform.cms.dto.PageRequestDto;
import com.ngo.platform.cms.dto.PageResponseDto;
import com.ngo.platform.common.dto.ApiMessage;
import com.ngo.platform.common.dto.PageResponse;
import com.ngo.platform.common.enums.PublishStatus;
import com.ngo.platform.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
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
@RequestMapping("/api/v1/admin/cms")
@Tag(name = "Admin — CMS", description = "Pages, homepage sections and navigation")
public class CmsAdminController {

    private final CmsService cmsService;

    public CmsAdminController(CmsService cmsService) {
        this.cmsService = cmsService;
    }

    // ---- Pages ----

    @GetMapping("/pages")
    @PreAuthorize("hasAuthority('VIEW_PAGE')")
    @Operation(summary = "List CMS pages")
    public ResponseEntity<PageResponse<PageResponseDto>> listPages(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) PublishStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(cmsService.listPages(q, status,
                PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100),
                        Sort.by(Sort.Direction.ASC, "sortOrder").and(Sort.by("title")))));
    }

    @GetMapping("/pages/{id}")
    @PreAuthorize("hasAuthority('VIEW_PAGE')")
    @Operation(summary = "Read a CMS page")
    public ResponseEntity<PageResponseDto> getPage(@PathVariable Long id) {
        return ResponseEntity.ok(cmsService.getPage(id));
    }

    @GetMapping("/pages/{id}/revisions")
    @PreAuthorize("hasAuthority('VIEW_PAGE')")
    @Operation(summary = "List recent page title and content revisions")
    public ResponseEntity<List<PageRevision>> revisions(@PathVariable Long id) {
        return ResponseEntity.ok(cmsService.pageRevisions(id));
    }

    @PostMapping("/pages")
    @PreAuthorize("hasAuthority('MANAGE_PAGE')")
    @Operation(summary = "Create a CMS page")
    public ResponseEntity<PageResponseDto> createPage(@Valid @RequestBody PageRequestDto request,
                                                      @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(cmsService.createPage(request, actor));
    }

    @PutMapping("/pages/{id}")
    @PreAuthorize("hasAuthority('MANAGE_PAGE')")
    @Operation(summary = "Update a CMS page")
    public ResponseEntity<PageResponseDto> updatePage(@PathVariable Long id,
                                                      @Valid @RequestBody PageRequestDto request,
                                                      @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(cmsService.updatePage(id, request, actor));
    }

    @PostMapping("/pages/{id}/publish")
    @PreAuthorize("hasAuthority('PUBLISH_PAGE')")
    @Operation(summary = "Publish a page")
    public ResponseEntity<PageResponseDto> publish(@PathVariable Long id,
                                                   @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(cmsService.publishPage(id, true, actor));
    }

    @PostMapping("/pages/{id}/unpublish")
    @PreAuthorize("hasAuthority('PUBLISH_PAGE')")
    @Operation(summary = "Return a page to draft")
    public ResponseEntity<PageResponseDto> unpublish(@PathVariable Long id,
                                                     @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(cmsService.publishPage(id, false, actor));
    }

    @DeleteMapping("/pages/{id}")
    @PreAuthorize("hasAuthority('MANAGE_PAGE')")
    @Operation(summary = "Delete a CMS page")
    public ResponseEntity<ApiMessage> deletePage(@PathVariable Long id,
                                                 @AuthenticationPrincipal UserPrincipal actor) {
        cmsService.deletePage(id, actor);
        return ResponseEntity.ok(ApiMessage.of("Page deleted"));
    }

    // ---- Homepage ----

    @GetMapping("/homepage")
    @PreAuthorize("hasAuthority('VIEW_PAGE')")
    @Operation(summary = "List homepage sections")
    public ResponseEntity<List<HomepageSectionDto>> homepage() {
        return ResponseEntity.ok(cmsService.adminHomepageSections());
    }

    @PutMapping("/homepage/{id}")
    @PreAuthorize("hasAuthority('MANAGE_HOMEPAGE')")
    @Operation(summary = "Update a homepage section")
    public ResponseEntity<HomepageSectionDto> updateSection(@PathVariable Long id,
                                                            @Valid @RequestBody HomepageSectionDto request,
                                                            @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(cmsService.updateSection(id, request, actor));
    }

    @PostMapping("/homepage")
    @PreAuthorize("hasAuthority('MANAGE_HOMEPAGE')")
    @Operation(summary = "Add a hero slide")
    public ResponseEntity<HomepageSectionDto> createSection(
            @Valid @RequestBody HomepageSectionDto request,
            @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(cmsService.createSection(request, actor));
    }

    @DeleteMapping("/homepage/{id}")
    @PreAuthorize("hasAuthority('MANAGE_HOMEPAGE')")
    @Operation(summary = "Remove a hero slide")
    public ResponseEntity<Void> deleteSection(@PathVariable Long id,
                                              @AuthenticationPrincipal UserPrincipal actor) {
        cmsService.deleteSection(id, actor);
        return ResponseEntity.noContent().build();
    }

    // ---- Navigation ----

    @GetMapping("/navigation")
    @PreAuthorize("hasAuthority('VIEW_PAGE')")
    @Operation(summary = "Read navigation for a location")
    public ResponseEntity<List<NavigationItemDto>> navigation(
            @RequestParam(defaultValue = "HEADER") String location) {
        return ResponseEntity.ok(cmsService.navigation(location));
    }

    @PostMapping("/navigation")
    @PreAuthorize("hasAuthority('MANAGE_NAVIGATION')")
    @Operation(summary = "Add a navigation item")
    public ResponseEntity<NavigationItemDto> createNavigation(@Valid @RequestBody NavigationItemDto request,
                                                              @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(cmsService.createNavigation(request, actor));
    }

    @PutMapping("/navigation/{id}")
    @PreAuthorize("hasAuthority('MANAGE_NAVIGATION')")
    @Operation(summary = "Update a navigation item")
    public ResponseEntity<NavigationItemDto> updateNavigation(@PathVariable Long id,
                                                              @Valid @RequestBody NavigationItemDto request,
                                                              @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(cmsService.updateNavigation(id, request, actor));
    }

    @DeleteMapping("/navigation/{id}")
    @PreAuthorize("hasAuthority('MANAGE_NAVIGATION')")
    @Operation(summary = "Delete a navigation item")
    public ResponseEntity<ApiMessage> deleteNavigation(@PathVariable Long id,
                                                       @AuthenticationPrincipal UserPrincipal actor) {
        cmsService.deleteNavigation(id, actor);
        return ResponseEntity.ok(ApiMessage.of("Navigation item deleted"));
    }
}

