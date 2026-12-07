package com.ngo.platform.report;

import com.ngo.platform.media.Media;
import com.ngo.platform.media.MediaService;
import com.ngo.platform.report.dto.ReportResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.io.IOException;
import java.io.InputStream;
import java.util.List;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/public/reports")
@Tag(name = "Public — Reports")
public class PublicReportController {

    private final ReportService reportService;
    private final MediaService mediaService;

    public PublicReportController(ReportService reportService, MediaService mediaService) {
        this.reportService = reportService;
        this.mediaService = mediaService;
    }

    @GetMapping
    @Operation(summary = "Published reports, optionally filtered by type")
    public ResponseEntity<List<ReportResponse>> list(@RequestParam(required = false) String type) {
        return ResponseEntity.ok(reportService.publicList(type));
    }

    @GetMapping("/{id}/download")
    @Operation(summary = "Download a published report")
    public ResponseEntity<InputStreamResource> download(@PathVariable Long id) throws IOException {
        Media media = reportService.recordDownload(id);
        InputStream stream = mediaService.openStream(media);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(media.getContentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"" + media.getOriginalFilename().replaceAll("[^A-Za-z0-9._-]", "_") + "\"")
                .body(new InputStreamResource(stream));
    }
}
