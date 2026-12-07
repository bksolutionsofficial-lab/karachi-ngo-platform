package com.ngo.platform.common;

import com.ngo.platform.common.enums.PublishStatus;
import java.time.Instant;

/**
 * Contract implemented by every publishable content entity (programs, projects, campaigns, news,
 * events, reports, gallery albums). Allows shared publishing logic without inheritance.
 */
public interface PublishableContent {

    Long getId();

    String getSlug();

    PublishStatus getStatus();

    void setStatus(PublishStatus status);

    void setPublishedAt(Instant publishedAt);

    Instant getPublishedAt();

    String getTitle();
}
