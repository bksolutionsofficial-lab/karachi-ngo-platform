package com.ngo.platform.common;

import com.ngo.platform.config.AppProperties;
import com.ngo.platform.media.Media;
import com.ngo.platform.media.MediaRepository;
import com.ngo.platform.media.dto.MediaResponse;
import java.util.Optional;
import org.springframework.stereotype.Component;

/**
 * Resolves media ids to public URLs for content DTOs. Kept in one place so modules do not each
 * re-implement the media URL rule.
 */
@Component
public class ContentMapper {

    private final MediaRepository mediaRepository;
    private final AppProperties properties;

    public ContentMapper(MediaRepository mediaRepository, AppProperties properties) {
        this.mediaRepository = mediaRepository;
        this.properties = properties;
    }

    public MediaResponse media(Long mediaId) {
        if (mediaId == null) {
            return null;
        }
        return mediaRepository.findByIdAndDeletedAtIsNull(mediaId)
                .map(media -> MediaResponse.from(media, properties))
                .orElse(null);
    }

    public String mediaUrl(Long mediaId) {
        return Optional.ofNullable(media(mediaId)).map(MediaResponse::url).orElse(null);
    }
}
