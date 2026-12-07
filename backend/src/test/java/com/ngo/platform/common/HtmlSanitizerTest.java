package com.ngo.platform.common;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

/**
 * Stored XSS is the threat model here: the editor is privileged, but a compromised editor account
 * or a pasted payload must never reach the database in executable form.
 */
class HtmlSanitizerTest {

    private final HtmlSanitizer sanitizer = new HtmlSanitizer();

    @Nested
    @DisplayName("script injection")
    class Scripts {

        @Test
        void removesInlineScriptTags() {
            String result = sanitizer.sanitize("<p>Hello</p><script>alert('xss')</script><p>World</p>");
            assertThat(result).doesNotContain("script").contains("Hello").contains("World");
        }

        @Test
        void removesEventHandlers() {
            String result = sanitizer.sanitize("<p onclick=\"steal()\">Read more</p>");
            assertThat(result).doesNotContain("onclick").contains("Read more");
        }

        @ParameterizedTest
        @ValueSource(strings = {
                "<img src=x onerror=alert(1)>",
                "<svg/onload=alert(1)>",
                "<body onload=alert(1)>",
                "<iframe src=\"javascript:alert(1)\"></iframe>",
                "<a href=\"javascript:alert(1)\">click</a>",
        })
        void stripsCommonPayloadVectors(String payload) {
            String result = sanitizer.sanitize(payload);
            if (result != null) {
                assertThat(result.toLowerCase()).doesNotContain("javascript:")
                        .doesNotContain("onerror")
                        .doesNotContain("onload");
            }
        }
    }

    @Nested
    @DisplayName("permitted content")
    class Allowed {

        @Test
        void keepsFormattingAndStructure() {
            String html = "<h2>Our work</h2><p><strong>Bold</strong> and <em>italic</em></p>"
                    + "<ul><li>One</li></ul><blockquote>Quote</blockquote>";
            String result = sanitizer.sanitize(html);
            assertThat(result)
                    .contains("<h2>Our work</h2>")
                    .contains("<strong>Bold</strong>")
                    .contains("<li>One</li>")
                    .contains("<blockquote>");
        }

        @Test
        void keepsSafeLinksAndAddsRelForTargetBlank() {
            String result = sanitizer.sanitize(
                    "<a href=\"https://example.org/report\" target=\"_blank\">Report</a>");
            assertThat(result)
                    .contains("href=\"https://example.org/report\"")
                    .contains("rel=\"noopener noreferrer\"");
        }

        @Test
        void allowsOnlyWhitelistedEmbedHosts() {
            String allowed = sanitizer.sanitize(
                    "<iframe src=\"https://www.youtube.com/embed/abc123\" title=\"Talk\"></iframe>");
            assertThat(allowed).contains("youtube.com/embed/abc123").contains("loading=\"lazy\"");

            String blocked = sanitizer.sanitize("<iframe src=\"https://evil.example/track\"></iframe>");
            assertThat(blocked == null || blocked.isBlank()).isTrue();
        }

        @Test
        void returnsNullForBlankInput() {
            assertThat(sanitizer.sanitize(null)).isNull();
            assertThat(sanitizer.sanitize("   ")).isNull();
        }
    }

    @Nested
    @DisplayName("normalisation")
    class Normalisation {

        @Test
        void dropsStylesAndClassAttributesFromAuthoringNoise() {
            String result = sanitizer.sanitize("<p style=\"color:red\" class=\"x\">Text</p>");
            assertThat(result).doesNotContain("style=").doesNotContain("class=").contains("Text");
        }

        @Test
        void keepsDataUriImagesWithinTheAllowedProtocolList() {
            String tiny = "data:image/png;base64,iVBORw0KGgo=";
            String result = sanitizer.sanitize("<img src=\"" + tiny + "\" alt=\"Logo\">");
            assertThat(result).contains("data:image/png");
        }
    }
}
