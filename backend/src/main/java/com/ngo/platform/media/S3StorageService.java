package com.ngo.platform.media;

import java.io.IOException;
import java.io.InputStream;

/**
 * Placeholder for object-storage deployments (Cloudflare R2, MinIO, S3).
 *
 * <p>The production target for this project is S3-compatible object storage. The concrete
 * implementation is intentionally absent from the compiled artifact until the client selects a
 * provider and supplies credentials, because adding the AWS SDK without a configured bucket would
 * only increase the attack surface and dependency weight. When credentials are available:
 *
 * <ol>
 *   <li>add {@code software.amazon.awssdk:s3}</li>
 *   <li>implement this interface with {@code S3Client} using a server-side endpoint override</li>
 *   <li>set {@code STORAGE_PROVIDER=S3} and the {@code STORAGE_S3_*} variables</li>
 * </ol>
 *
 * The current {@link StorageService} contract is provider-neutral, so no other module changes.
 */
public final class S3StorageService implements StorageService {

    private S3StorageService() {
        throw new UnsupportedOperationException(
                "S3 storage is not enabled in this build. See docs/DEPLOYMENT.md § Object storage.");
    }

    @Override
    public String store(String key, InputStream data, long size, String contentType) throws IOException {
        throw new UnsupportedOperationException("S3 storage is not enabled in this build");
    }

    @Override
    public InputStream read(String key) throws IOException {
        throw new UnsupportedOperationException("S3 storage is not enabled in this build");
    }

    @Override
    public boolean delete(String key) {
        throw new UnsupportedOperationException("S3 storage is not enabled in this build");
    }

    @Override
    public boolean exists(String key) {
        throw new UnsupportedOperationException("S3 storage is not enabled in this build");
    }

    @Override
    public String providerName() {
        return "S3";
    }
}
