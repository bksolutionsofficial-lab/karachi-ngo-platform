package com.ngo.platform.common;

import org.jsoup.Jsoup;
import org.jsoup.safety.Safelist;
import org.springframework.stereotype.Component;

/**
 * Server-side sanitisation of rich text produced by the admin editor.
 *
 * <p>Authoring is privileged, but stored XSS is still a realistic threat (compromised editor
 * account, pasted malicious markup, a future public submission path). Content is therefore
 * sanitised on write, not on read, so the database never contains executable markup.
 */
@Component
public class HtmlSanitizer {

    /** Formatting + structure + safe links/images. No scripts, no styles, no event handlers. */
    private static final Safelist SAFELIST = Safelist.relaxed()
            .addTags("figure", "figcaption", "h1", "h2", "h3", "h4", "h5", "h6", "hr", "iframe")
            .addAttributes("a", "target", "rel")
            .addAttributes("img", "src", "alt", "width", "height", "loading")
            .addAttributes("iframe", "src", "title", "width", "height", "allow", "allowfullscreen",
                    "frameborder", "loading")
            .addProtocols("a", "href", "http", "https", "mailto", "tel")
            .addProtocols("img", "src", "http", "https", "data")
            .addProtocols("iframe", "src", "https")
            .preserveRelativeLinks(true);

    public String sanitize(String html) {
        if (html == null || html.isBlank()) {
            return null;
        }
        // Only allow embeds from an explicit allowlist of hosts.
        org.jsoup.nodes.Document document = Jsoup.parseBodyFragment(html);
        document.select("iframe").forEach(iframe -> {
            String src = iframe.attr("src").toLowerCase();
            boolean allowed = src.startsWith("https://www.youtube.com/")
                    || src.startsWith("https://www.youtube-nocookie.com/")
                    || src.startsWith("https://player.vimeo.com/");
            if (!allowed) {
                iframe.remove();
            } else {
                iframe.attr("loading", "lazy");
            }
        });
        document.select("a").forEach(link -> {
            if (link.attr("target").equals("_blank")) {
                link.attr("rel", "noopener noreferrer");
            }
        });
        return Jsoup.clean(document.body().html(), SAFELIST);
    }
}
