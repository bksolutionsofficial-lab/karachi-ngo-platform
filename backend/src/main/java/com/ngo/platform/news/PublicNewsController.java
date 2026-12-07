package com.ngo.platform.news;

import com.ngo.platform.news.dto.NewsArticleResponse;
import com.ngo.platform.news.dto.NewsCategoryResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/public/news")
@Tag(name = "Public — News")
public class PublicNewsController {

    private final NewsService newsService;

    public PublicNewsController(NewsService newsService) {
        this.newsService = newsService;
    }

    @GetMapping
    @Operation(summary = "Published articles, optionally filtered by category or tag")
    public ResponseEntity<List<NewsArticleResponse>> list(
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) String tag) {
        return ResponseEntity.ok(newsService.publicList(categoryId, tag));
    }

    @GetMapping("/{slug}")
    @Operation(summary = "A published article by slug")
    public ResponseEntity<NewsArticleResponse> detail(@PathVariable String slug) {
        return ResponseEntity.ok(newsService.publicDetail(slug));
    }

    @GetMapping("/categories")
    @Operation(summary = "News categories")
    public ResponseEntity<List<NewsCategoryResponse>> categories() {
        return ResponseEntity.ok(newsService.categories());
    }
}
