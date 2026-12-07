package com.ngo.platform.news;

import com.ngo.platform.common.ContentQuery;
import com.ngo.platform.common.dto.ApiMessage;
import com.ngo.platform.common.dto.PageResponse;
import com.ngo.platform.news.dto.NewsArticleRequest;
import com.ngo.platform.news.dto.NewsArticleResponse;
import com.ngo.platform.news.dto.NewsCategoryResponse;
import com.ngo.platform.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Set;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/news")
@Tag(name = "Admin — News", description = "News articles and categories")
public class NewsController {

    private static final Set<String> SORTABLE = Set.of("title", "publishedAt", "createdAt", "updatedAt", "viewCount");

    private final NewsService newsService;

    public NewsController(NewsService newsService) {
        this.newsService = newsService;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('VIEW_ARTICLE')")
    public ResponseEntity<PageResponse<NewsArticleResponse>> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "") String sort) {
        return ResponseEntity.ok(newsService.search(ContentQuery.of(q, status,
                categoryId == null ? null : categoryId.toString(), page, size, sort, SORTABLE)));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('VIEW_ARTICLE')")
    public ResponseEntity<NewsArticleResponse> get(@PathVariable Long id) {
        return ResponseEntity.ok(newsService.get(id));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('MANAGE_ARTICLE')")
    public ResponseEntity<NewsArticleResponse> create(@Valid @RequestBody NewsArticleRequest request,
                                                      @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(newsService.create(request, actor));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('MANAGE_ARTICLE')")
    public ResponseEntity<NewsArticleResponse> update(@PathVariable Long id,
                                                      @Valid @RequestBody NewsArticleRequest request,
                                                      @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(newsService.update(id, request, actor));
    }

    @PostMapping("/{id}/publish")
    @PreAuthorize("hasAuthority('PUBLISH_ARTICLE')")
    public ResponseEntity<NewsArticleResponse> publish(@PathVariable Long id,
                                                       @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(newsService.publish(id, true, actor));
    }

    @PostMapping("/{id}/unpublish")
    @PreAuthorize("hasAuthority('PUBLISH_ARTICLE')")
    public ResponseEntity<NewsArticleResponse> unpublish(@PathVariable Long id,
                                                         @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(newsService.publish(id, false, actor));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('MANAGE_ARTICLE')")
    public ResponseEntity<ApiMessage> delete(@PathVariable Long id,
                                             @AuthenticationPrincipal UserPrincipal actor) {
        newsService.delete(id, actor);
        return ResponseEntity.ok(ApiMessage.of("Article deleted"));
    }

    @GetMapping("/categories")
    @PreAuthorize("hasAuthority('VIEW_ARTICLE')")
    public ResponseEntity<List<NewsCategoryResponse>> categories() {
        return ResponseEntity.ok(newsService.categories());
    }

    @PostMapping("/categories")
    @PreAuthorize("hasAuthority('MANAGE_NEWS_CATEGORY')")
    @Operation(summary = "Create a news category")
    public ResponseEntity<NewsCategoryResponse> createCategory(@RequestParam String name) {
        return ResponseEntity.ok(newsService.createCategory(name));
    }

    @DeleteMapping("/categories/{id}")
    @PreAuthorize("hasAuthority('MANAGE_NEWS_CATEGORY')")
    public ResponseEntity<ApiMessage> deleteCategory(@PathVariable Long id,
                                                     @AuthenticationPrincipal UserPrincipal actor) {
        newsService.deleteCategory(id, actor);
        return ResponseEntity.ok(ApiMessage.of("Category deleted"));
    }
}
