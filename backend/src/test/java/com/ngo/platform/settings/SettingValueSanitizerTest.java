package com.ngo.platform.settings;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

/**
 * Every settings write passes through this sanitiser before it reaches the database, and the stored
 * value is rendered straight into the public site. The tests therefore cover correctness (a colour
 * must be a colour) and safety (a value must never be able to become markup or script).
 */
class SettingValueSanitizerTest {

    @Nested
    @DisplayName("booleans")
    class Booleans {

        @ParameterizedTest
        @ValueSource(strings = {"true", "TRUE", "True", " true ", "1"})
        void recognisesTruthyInput(String input) {
            // Note: Java's Boolean.parseBoolean only understands "true" case-insensitively; anything
            // else becomes "false". "1" is deliberately included to document that behaviour.
            String expected = input.trim().equalsIgnoreCase("true") ? "true" : "false";
            assertThat(SettingValueSanitizer.sanitize("BOOLEAN", input)).isEqualTo(expected);
        }

        @ParameterizedTest
        @ValueSource(strings = {"false", "no", "", "0", "off"})
        void everythingElseIsFalse(String input) {
            assertThat(SettingValueSanitizer.sanitize("BOOLEAN", input)).isEqualTo("false");
        }
    }

    @Nested
    @DisplayName("numbers")
    class Numbers {

        @ParameterizedTest
        @CsvSource({
                "10, 10",
                "' 42 ', 42",
                "'1,000', 1000",
                "'12px', 12",
                "-5, -5",
        })
        void stripsNonDigits(String input, String expected) {
            assertThat(SettingValueSanitizer.sanitize("NUMBER", input)).isEqualTo(expected);
        }

        @Test
        @DisplayName("a hyphen inside the value never yields a negative number")
        void interiorHyphenIsNotNegative() {
            assertThat(SettingValueSanitizer.sanitize("NUMBER", "1-2")).isEqualTo("12");
        }
    }

    @Nested
    @DisplayName("colours")
    class Colours {

        @ParameterizedTest
        @ValueSource(strings = {"#0f5c4e", "#FFF", "#12345678"})
        void acceptsValidHex(String input) {
            assertThat(SettingValueSanitizer.sanitize("COLOR", input)).isEqualTo(input.toLowerCase());
        }

        @Test
        void normalisesCase() {
            assertThat(SettingValueSanitizer.sanitize("COLOR", "#0F5C4E")).isEqualTo("#0f5c4e");
        }

        @ParameterizedTest
        @ValueSource(strings = {"red", "0f5c4e", "#12345", "#zzzzzz", "rgb(1,2,3)", ""})
        void rejectsAnythingElse(String input) {
            assertThat(SettingValueSanitizer.sanitize("COLOR", input)).isEmpty();
        }

        @Test
        @DisplayName("a CSS expression cannot be smuggled through the colour field")
        void rejectsCssInjection() {
            assertThat(SettingValueSanitizer.sanitize("COLOR", "#fff;background:url(javascript:alert(1))"))
                    .isEmpty();
        }
    }

    @Nested
    @DisplayName("urls")
    class Urls {

        @ParameterizedTest
        @ValueSource(strings = {
                "https://example.org/logo.png",
                "http://example.org",
                "/images/logo.png",
        })
        void acceptsAbsoluteAndRelative(String input) {
            assertThat(SettingValueSanitizer.sanitize("URL", input)).isEqualTo(input);
        }

        @ParameterizedTest
        @ValueSource(strings = {
                "javascript:alert(1)",
                "JavaScript:alert(1)",
                "data:text/html;base64,PHNjcmlwdD4=",
                "vbscript:msgbox",
                "//evil.example/pixel.gif",
                "example.org/logo.png",
        })
        void rejectsDangerousOrAmbiguous(String input) {
            assertThat(SettingValueSanitizer.sanitize("URL", input)).isEmpty();
        }

        @Test
        void imageTypeUsesTheSameRules() {
            assertThat(SettingValueSanitizer.sanitize("IMAGE", "javascript:alert(1)")).isEmpty();
            assertThat(SettingValueSanitizer.sanitize("IMAGE", "/logo.svg")).isEqualTo("/logo.svg");
        }
    }

    @Nested
    @DisplayName("emails")
    class Emails {

        @Test
        void acceptsAPlausibleAddress() {
            assertThat(SettingValueSanitizer.sanitize("EMAIL", "info@ngo.org.pk"))
                    .isEqualTo("info@ngo.org.pk");
        }

        @ParameterizedTest
        @ValueSource(strings = {"not-an-email", "a@b", "a b@c.org", "@ngo.org", ""})
        void rejectsMalformed(String input) {
            assertThat(SettingValueSanitizer.sanitize("EMAIL", input)).isEmpty();
        }
    }

    @Nested
    @DisplayName("free text")
    class FreeText {

        @Test
        @DisplayName("tags are stripped so a setting can never become script")
        void stripsTags() {
            assertThat(SettingValueSanitizer.sanitize("TEXT", "<script>alert(1)</script>Logo"))
                    .isEqualTo("alert(1)Logo");
        }

        @Test
        @DisplayName("a bare comparison is not treated as markup")
        void keepsBareComparisons() {
            assertThat(SettingValueSanitizer.sanitize("TEXTAREA", "We serve 5 < 10 schools"))
                    .isEqualTo("We serve 5 < 10 schools");
        }

        @Test
        @DisplayName("an event handler cannot survive inside a kept tag")
        void stripsAttributesWithHandlers() {
            assertThat(SettingValueSanitizer.sanitize("TEXT", "Hi <img src=x onerror=alert(1)> there"))
                    .isEqualTo("Hi  there");
        }

        @Test
        void removesHtmlComments() {
            assertThat(SettingValueSanitizer.sanitize("TEXT", "Before<!-- hidden -->After"))
                    .isEqualTo("BeforeAfter");
        }

        @Test
        void trimsSurroundingWhitespace() {
            assertThat(SettingValueSanitizer.sanitize("TEXT", "   Karachi Education Foundation  "))
                    .isEqualTo("Karachi Education Foundation");
        }

        @Test
        void textareaUsesTheSameRules() {
            assertThat(SettingValueSanitizer.sanitize("TEXTAREA", "<b>Bold</b> claim"))
                    .isEqualTo("Bold claim");
        }
    }

    @Test
    void nullInNullOut() {
        assertThat(SettingValueSanitizer.sanitize("TEXT", null)).isNull();
        assertThat(SettingValueSanitizer.sanitize(null, "value")).isEqualTo("value");
    }
}
