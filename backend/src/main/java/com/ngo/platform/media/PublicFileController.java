package com.ngo.platform.media;

import java.io.IOException;
import java.io.InputStream;
import java.time.Duration;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Serves stored files by media id and opaque key.
 *
 * <p>The key segment must match the record, so guessing an id is not enough to read a file. Private
 * media is not served here at all. Responses are immutable-cacheable because content is keyed by a
 * random path and never rewritten in place.
 */
@RestController
@RequestMapping("/api/v1/files")
public class PublicFileController {

    private final MediaService mediaService;

    public PublicFileController(MediaService mediaService) {
        this.mediaService = mediaService;
    }

    @GetMapping("/{id}/{key}")
    public ResponseEntity<InputStreamResource> serve(@PathVariable Long id, @PathVariable String key)
            throws IOException {
        Media media = mediaService.require(id);
        if (!media.getStorageKey().equals(key) || media.getVisibility() != Media.Visibility.PUBLIC) {
            return ResponseEntity.notFound().build();
        }
        InputStream stream;
        try {
            stream = mediaService.openStream(media);
        } catch (IOException ex) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(media.getContentType()))
                .contentLength(media.getSizeBytes())
                .cacheControl(CacheControl.maxAge(Duration.ofDays(30)).cachePublic().immutable())
                .header("X-Content-Type-Options", "nosniff")
                .header("Content-Disposition", "inline; filename=\"" + safeName(media.getOriginalFilename()) + "\"")
                .body(new InputStreamResource(stream));
    }

    private static String safeName(String name) {
        return name == null ? "file" : name.replaceAll("[\\r\\n\"\\\\]", "_");
    }
}
