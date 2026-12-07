package com.ngo.platform.media;

import com.ngo.platform.config.AppProperties;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

/**
 * Filesystem-backed storage for local development and single-instance demos.
 *
 * <p>Files are written outside any web-served directory and are only reachable through the
 * access-controlled {@code /api/v1/files} endpoint. Keys are validated to forbid traversal.
 */
@Service
@ConditionalOnProperty(name = "app.storage.provider", havingValue = "LOCAL", matchIfMissing = true)
public class LocalFileStorageService implements StorageService {

    private static final Logger log = LoggerFactory.getLogger(LocalFileStorageService.class);

    private final Path root;

    public LocalFileStorageService(AppProperties properties) {
        this.root = Path.of(properties.storage().localRoot()).toAbsolutePath().normalize();
        try {
            Files.createDirectories(root);
            log.info("Local media storage root: {}", root);
        } catch (IOException ex) {
            throw new IllegalStateException("Cannot create media storage directory " + root, ex);
        }
    }

    @Override
    public String store(String key, InputStream data, long size, String contentType) throws IOException {
        Path target = resolve(key);
        Files.createDirectories(target.getParent());
        Files.copy(data, target, StandardCopyOption.REPLACE_EXISTING);
        return "LOCAL";
    }

    @Override
    public InputStream read(String key) throws IOException {
        Path target = resolve(key);
        if (!Files.isRegularFile(target)) {
            throw new IOException("Object not found");
        }
        return Files.newInputStream(target);
    }

    @Override
    public boolean delete(String key) {
        try {
            return Files.deleteIfExists(resolve(key));
        } catch (IOException ex) {
            log.warn("Failed to delete stored object {}: {}", key, ex.getMessage());
            return false;
        }
    }

    @Override
    public boolean exists(String key) {
        return Files.isRegularFile(resolve(key));
    }

    @Override
    public String providerName() {
        return "LOCAL";
    }

    /** Resolves a key and refuses anything that escapes the configured root. */
    private Path resolve(String key) {
        if (key == null || key.isBlank() || key.contains("..") || key.startsWith("/") || key.contains("\\")) {
            throw new IllegalArgumentException("Invalid storage key");
        }
        Path resolved = root.resolve(key).normalize();
        if (!resolved.startsWith(root)) {
            throw new IllegalArgumentException("Invalid storage key");
        }
        return resolved;
    }
}
