package com.ngo.platform.event;

import com.ngo.platform.common.ContentQuery;
import com.ngo.platform.common.dto.ApiMessage;
import com.ngo.platform.common.dto.PageResponse;
import com.ngo.platform.event.dto.EventRequest;
import com.ngo.platform.event.dto.EventResponse;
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
@RequestMapping("/api/v1/admin/events")
@Tag(name = "Admin — Events")
public class EventController {

    private static final Set<String> SORTABLE = Set.of("title", "startsAt", "createdAt", "updatedAt");

    private final EventService eventService;

    public EventController(EventService eventService) {
        this.eventService = eventService;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('VIEW_EVENT')")
    public ResponseEntity<PageResponse<EventResponse>> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "startsAt,desc") String sort) {
        return ResponseEntity.ok(eventService.search(
                ContentQuery.of(q, status, null, page, size, sort, SORTABLE)));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('VIEW_EVENT')")
    public ResponseEntity<EventResponse> get(@PathVariable Long id) {
        return ResponseEntity.ok(eventService.get(id));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('MANAGE_EVENT')")
    public ResponseEntity<EventResponse> create(@Valid @RequestBody EventRequest request,
                                                @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(eventService.create(request, actor));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('MANAGE_EVENT')")
    public ResponseEntity<EventResponse> update(@PathVariable Long id,
                                                @Valid @RequestBody EventRequest request,
                                                @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(eventService.update(id, request, actor));
    }

    @PostMapping("/{id}/publish")
    @PreAuthorize("hasAuthority('PUBLISH_EVENT')")
    public ResponseEntity<EventResponse> publish(@PathVariable Long id,
                                                 @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(eventService.publish(id, true, actor));
    }

    @PostMapping("/{id}/unpublish")
    @PreAuthorize("hasAuthority('PUBLISH_EVENT')")
    public ResponseEntity<EventResponse> unpublish(@PathVariable Long id,
                                                   @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(eventService.publish(id, false, actor));
    }

    @PostMapping("/{id}/cancel")
    @PreAuthorize("hasAuthority('PUBLISH_EVENT')")
    @Operation(summary = "Cancel a published event")
    public ResponseEntity<EventResponse> cancel(@PathVariable Long id,
                                                @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(eventService.cancel(id, actor));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('MANAGE_EVENT')")
    public ResponseEntity<ApiMessage> delete(@PathVariable Long id,
                                             @AuthenticationPrincipal UserPrincipal actor) {
        eventService.delete(id, actor);
        return ResponseEntity.ok(ApiMessage.of("Event deleted"));
    }
}
