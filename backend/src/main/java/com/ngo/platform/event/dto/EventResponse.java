package com.ngo.platform.event.dto;

import com.ngo.platform.event.Event;
import java.time.Instant;

public record EventResponse(
        Long id,
        String slug,
        String title,
        String descriptionHtml,
        Long coverImageId,
        String coverImageUrl,
        String locationName,
        String address,
        Instant startsAt,
        Instant endsAt,
        String registrationUrl,
        Integer capacity,
        String status,
        boolean featured,
        String seoTitle,
        String seoDescription,
        Instant publishedAt,
        Instant createdAt,
        Instant updatedAt) {

    public static EventResponse from(Event event, String coverUrl) {
        return new EventResponse(event.getId(), event.getSlug(), event.getTitle(), event.getDescriptionHtml(),
                event.getCoverImageId(), coverUrl, event.getLocationName(), event.getAddress(),
                event.getStartsAt(), event.getEndsAt(), event.getRegistrationUrl(), event.getCapacity(),
                event.getStatus().name(), event.isFeatured(), event.getSeoTitle(), event.getSeoDescription(),
                event.getPublishedAt(), event.getCreatedAt(), event.getUpdatedAt());
    }
}
