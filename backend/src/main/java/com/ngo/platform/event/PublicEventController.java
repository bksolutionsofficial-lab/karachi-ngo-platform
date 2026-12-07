package com.ngo.platform.event;

import com.ngo.platform.event.dto.EventResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/public/events")
@Tag(name = "Public — Events")
public class PublicEventController {

    private final EventService eventService;

    public PublicEventController(EventService eventService) {
        this.eventService = eventService;
    }

    @GetMapping
    @Operation(summary = "Published events in date order")
    public ResponseEntity<List<EventResponse>> list() {
        return ResponseEntity.ok(eventService.publicUpcoming());
    }

    @GetMapping("/{slug}")
    @Operation(summary = "A published event by slug")
    public ResponseEntity<EventResponse> detail(@PathVariable String slug) {
        return ResponseEntity.ok(eventService.publicDetail(slug));
    }
}
