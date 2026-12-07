package com.ngo.platform.media;

import com.ngo.platform.audit.AuditService;
import com.ngo.platform.common.enums.AuditAction;
import com.ngo.platform.common.enums.AuditModule;
import com.ngo.platform.config.AppProperties;
import com.ngo.platform.exception.BadRequestException;
import com.ngo.platform.exception.ResourceNotFoundException;
import com.ngo.platform.media.dto.MediaResponse;
import com.ngo.platform.media.dto.UpdateMediaRequest;
import com.ngo.platform.security.UserPrincipal;
import java.io.IOException;
import java.io.InputStream;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.time.YearMonth;
import java.util.HexFormat;
import java.util.Map;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

/**
 * Media library.
 *
 * <p>Upload pipeline: size check → magic-byte sniff → random storage key → content-addressed
 * checksum → persist metadata. The original filename is stored for display only and never used to
 * build a path. Executables, HTML and anything not allowlisted are rejected.
 */
@Service
public class MediaService {

    private static final int HEADER_BYTES = 64;
    private static final long MAX_IMAGE_BYTES = 10L * 1024 * 1024;

    private final MediaRepository repository;
    private final StorageService storageService;
    private final AppProperties properties;
    private final AuditService auditService;
    private final MediaReferenceCounter referenceCounter;

    public MediaService(MediaRepository repository, StorageService storageService,
                        AppProperties properties, AuditService auditService,
                        MediaReferenceCounter referenceCounter) {
        this.repository = repository;
        this.storageService = storageService;
        this.properties = properties;
        this.auditService = auditService;
        this.referenceCounter = referenceCounter;
    }

    @Transactional(readOnly = true)
    public Page<MediaResponse> list(String category, String search, Pageable pageable) {
        var spec = org.springframework.data.jpa.domain.Specification
                .<Media>where((root, q, cb) -> cb.isNull(root.get("deletedAt")));
        if (category != null && !category.isBlank()) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("category"), category));
        }
        if (search != null && !search.isBlank()) {
            String like = "%" + search.trim().toLowerCase() + "%";
            spec = spec.and((root, q, cb) -> cb.or(
                    cb.like(cb.lower(root.get("originalFilename")), like),
                    cb.like(cb.lower(root.get("altText")), like),
                    cb.like(cb.lower(root.get("caption")), like)));
        }
        return repository.findAll(spec, pageable).map(m -> MediaResponse.from(m, properties));
    }

    @Transactional
    public MediaResponse upload(MultipartFile file, String category, String altText, UserPrincipal actor) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("No file was uploaded");
        }
        long limit = Math.min(properties.storage().maxUploadBytes(), MAX_IMAGE_BYTES);
        if (file.getSize() > limit) {
            throw new BadRequestException("The file exceeds the " + (limit / (1024 * 1024)) + " MB limit");
        }
        if (file.getOriginalFilename() != null && file.getOriginalFilename().length() > 255) {
            throw new BadRequestException("The filename is too long");
        }

        byte[] header = new byte[HEADER_BYTES];
        int read;
        try (InputStream in = file.getInputStream()) {
            read = in.read(header);
        } catch (IOException ex) {
            throw new BadRequestException("The upload could not be read");
        }
        FileTypeDetector.Detected detected = FileTypeDetector.detect(file.getContentType(),
                file.getOriginalFilename(), read > 0 ? header : new byte[0]);

        String key = buildKey(detected.extension());
        String checksum;
        try (InputStream in = file.getInputStream()) {
            checksum = sha256(in);
            try (InputStream second = file.getInputStream()) {
                storageService.store(key, second, file.getSize(), detected.contentType());
            }
        } catch (IOException ex) {
            throw new BadRequestException("The upload could not be stored");
        }

        Media media = new Media(key, sanitiseFilename(file.getOriginalFilename()), detected.contentType(),
                file.getSize(), checksum, null, null, storageService.providerName(), actor.userId());
        media.setAltText(altText);
        media.setCategory(category == null || category.isBlank() ? "GENERAL" : category.toUpperCase());
        media.setVisibility(Media.Visibility.PUBLIC);
        repository.save(media);
        auditService.record(AuditAction.MEDIA_UPLOADED, AuditModule.MEDIA, "Media", media.getId(),
                "Uploaded " + media.getOriginalFilename() + " (" + media.getContentType() + ", "
                        + media.getSizeBytes() + " bytes)", null);
        return MediaResponse.from(media, properties);
    }

    @Transactional(readOnly = true)
    public MediaResponse get(Long id) {
        return MediaResponse.from(require(id), properties);
    }

    @Transactional
    public MediaResponse update(Long id, UpdateMediaRequest request) {
        Media media = require(id);
        if (request.altText() != null) {
            media.setAltText(request.altText());
        }
        if (request.caption() != null) {
            media.setCaption(request.caption());
        }
        if (request.category() != null && !request.category().isBlank()) {
            media.setCategory(request.category().toUpperCase());
        }
        if (request.visibility() != null) {
            media.setVisibility(Media.Visibility.valueOf(request.visibility()));
        }
        repository.save(media);
        return MediaResponse.from(media, properties);
    }

    @Transactional
    public void delete(Long id) {
        Media media = require(id);
        media.setDeletedAt(Instant.now());
        repository.save(media);
        storageService.delete(media.getStorageKey());
        auditService.record(AuditAction.MEDIA_DELETED, AuditModule.MEDIA, "Media", id,
                "Deleted " + media.getOriginalFilename(), null);
    }

    /** Access-controlled read used by the file endpoint. */
    @Transactional(readOnly = true)
    public Media require(Long id) {
        Media media = repository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Media", id));
        return media;
    }

    @Transactional(readOnly = true)
    public InputStream openStream(Media media) throws IOException {
        return storageService.read(media.getStorageKey());
    }

    /** Guard used before deleting content that references an image. */
    @Transactional(readOnly = true)
    public boolean isReferenced(Long mediaId) {
        return referenceCounter.count(mediaId) > 0;
    }

    @Transactional(readOnly = true)
    public long totalCount() {
        return repository.countByDeletedAtIsNull();
    }

    private String buildKey(String extension) {
        YearMonth now = YearMonth.now();
        return String.format("%d/%02d/%s.%s", now.getYear(), now.getMonthValue(),
                UUID.randomUUID().toString().replace("-", ""), extension);
    }

    private static String sanitiseFilename(String filename) {
        if (filename == null || filename.isBlank()) {
            return "upload";
        }
        String base = filename.replace("\\", "/");
        int slash = base.lastIndexOf('/');
        if (slash >= 0) {
            base = base.substring(slash + 1);
        }
        base = base.replaceAll("[\\p{Cntrl}\"]", "").trim();
        return base.isEmpty() ? "upload" : base.substring(0, Math.min(base.length(), 255));
    }

    private static String sha256(InputStream in) throws IOException {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] buffer = new byte[8192];
            int n;
            while ((n = in.read(buffer)) > 0) {
                digest.update(buffer, 0, n);
            }
            return HexFormat.of().formatHex(digest.digest());
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 is required", ex);
        }
    }

    /**
     * Counts content rows that point at a media record. Implemented in SQL rather than JPA
     * relationships so media does not create a dependency web across modules.
     */
    public interface MediaReferenceCounter {
        long count(Long mediaId);
    }
}
