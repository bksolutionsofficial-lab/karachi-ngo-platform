package com.ngo.platform.media;

import java.io.IOException;
import java.io.InputStream;

/**
 * Storage abstraction. Implementations must never expose the local filesystem layout, must use
 * the caller-supplied opaque key verbatim, and must reject path traversal attempts.
 */
public interface StorageService {

    /**
     * @param key      opaque, server-generated storage key (never user supplied)
     * @param data     stream of validated bytes
     * @param size     exact byte length
     * @param contentType sniffed content type (not the browser-reported one)
     * @return the provider name for audit purposes
     */
    String store(String key, InputStream data, long size, String contentType) throws IOException;

    /** Reads an object; caller is responsible for access control. */
    InputStream read(String key) throws IOException;

    boolean delete(String key);

    boolean exists(String key);

    String providerName();
}
