package com.ngo.platform.common.dto;

/** Simple message envelope for endpoints with no meaningful body. */
public record ApiMessage(String message) {
    public static ApiMessage of(String message) {
        return new ApiMessage(message);
    }
}
