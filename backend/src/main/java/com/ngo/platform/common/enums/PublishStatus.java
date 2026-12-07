package com.ngo.platform.common.enums;

/** Lifecycle for editable, publishable content. Mirrors the DB CHECK constraints. */
public enum PublishStatus {
    DRAFT,
    PUBLISHED,
    ARCHIVED;

    public boolean isPubliclyVisible() {
        return this == PUBLISHED;
    }
}
