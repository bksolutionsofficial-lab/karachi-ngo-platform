package com.ngo.platform.media;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Counts references to a media row across all modules with one query, so the media library can
 * refuse to delete an image that published content still uses.
 */
@Component
public class MediaReferenceCounterImpl implements MediaService.MediaReferenceCounter {

    private final JdbcTemplate jdbcTemplate;

    public MediaReferenceCounterImpl(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public long count(Long mediaId) {
        Long total = jdbcTemplate.queryForObject("""
                SELECT
                  (SELECT count(*) FROM cms_page WHERE hero_image_id = ? OR og_image_id = ?) +
                  (SELECT count(*) FROM homepage_section WHERE image_id = ?) +
                  (SELECT count(*) FROM program WHERE cover_image_id = ? AND deleted_at IS NULL) +
                  (SELECT count(*) FROM project WHERE cover_image_id = ? AND deleted_at IS NULL) +
                  (SELECT count(*) FROM campaign WHERE cover_image_id = ? AND deleted_at IS NULL) +
                  (SELECT count(*) FROM news_article WHERE cover_image_id = ? AND deleted_at IS NULL) +
                  (SELECT count(*) FROM event WHERE cover_image_id = ? AND deleted_at IS NULL) +
                  (SELECT count(*) FROM gallery_image WHERE media_id = ?) +
                  (SELECT count(*) FROM gallery_album WHERE cover_image_id = ? AND deleted_at IS NULL) +
                  (SELECT count(*) FROM transparency_report WHERE document_media_id = ? AND deleted_at IS NULL) +
                  (SELECT count(*) FROM app_user WHERE avatar_media_id = ? AND deleted_at IS NULL)
                """, Long.class,
                mediaId, mediaId, mediaId, mediaId, mediaId, mediaId, mediaId, mediaId, mediaId, mediaId,
                mediaId, mediaId);
        return total == null ? 0 : total;
    }
}
