package com.ngo.platform.common;

import java.util.Map;

/** Validated, normalised query parameters for admin content listings. */
public record ContentQuery(
        String q,
        String status,
        String categoryOrType,
        int page,
        int size,
        String sortProperty,
        boolean ascending) {

    private static final int DEFAULT_SIZE = 20;
    private static final int MAX_SIZE = 100;

    public static ContentQuery of(String q, String status, String categoryOrType, int page, int size,
                                  String sort, java.util.Set<String> allowedSortProperties) {
        String property = "createdAt";
        boolean ascending = false;
        if (sort != null && !sort.isBlank()) {
            String[] parts = sort.split(",");
            if (allowedSortProperties.contains(parts[0])) {
                property = parts[0];
            }
            ascending = parts.length > 1 && "asc".equalsIgnoreCase(parts[1]);
        }
        return new ContentQuery(
                q == null ? null : q.trim(),
                status,
                categoryOrType,
                Math.max(page, 0),
                Math.min(Math.max(size, 1), MAX_SIZE),
                property,
                ascending);
    }

    public org.springframework.data.domain.Pageable pageable() {
        return org.springframework.data.domain.PageRequest.of(page, size,
                org.springframework.data.domain.Sort.by(
                        ascending ? org.springframework.data.domain.Sort.Direction.ASC
                                : org.springframework.data.domain.Sort.Direction.DESC, sortProperty));
    }

    public Map<String, String> describe() {
        return Map.of("q", q == null ? "" : q, "status", status == null ? "" : status,
                "page", String.valueOf(page));
    }
}
