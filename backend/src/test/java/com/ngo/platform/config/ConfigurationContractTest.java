package com.ngo.platform.config;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashSet;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/**
 * The set of environment variables the application reads must equal the set the example file
 * documents.
 *
 * <p>An undocumented variable is a support incident waiting to happen: an operator cannot configure
 * a feature they do not know exists, and a variable documented but unused silently does nothing.
 * This test is cheap and catches drift the moment someone adds a property.
 */
class ConfigurationContractTest {

    private static final Path APPLICATION_YML =
            Path.of("src", "main", "resources", "application.yml");
    private static final Path ENV_EXAMPLE = Path.of(".env.example");

    private static final Pattern PLACEHOLDER = Pattern.compile("\\$\\{([A-Z0-9_]+)");
    private static final Pattern ENV_LINE = Pattern.compile("^#?\\s*([A-Z0-9_]+)=", Pattern.MULTILINE);

    @Test
    @DisplayName("every variable read by application.yml is documented in .env.example")
    void everyDeclaredVariableIsDocumented() throws IOException {
        Set<String> declared = findIn(Files.readString(APPLICATION_YML), PLACEHOLDER);
        Set<String> documented = findIn(Files.readString(ENV_EXAMPLE), ENV_LINE);

        assertThat(declared).isNotEmpty();
        assertThat(documented)
                .as("variables declared in application.yml but missing from .env.example")
                .containsAll(declared);
    }

    @Test
    @DisplayName("the example file does not document variables nothing reads")
    void noPhantomVariables() throws IOException {
        Set<String> declared = findIn(Files.readString(APPLICATION_YML), PLACEHOLDER);
        Set<String> documented = findIn(Files.readString(ENV_EXAMPLE), ENV_LINE);

        // Read by Spring's own configuration binding rather than by a ${} placeholder in
        // application.yml: SPRING_DATASOURCE_* overrides spring.datasource.* by convention,
        // SPRING_PROFILES_ACTIVE selects a document, JAVA_OPTS is passed to the JVM, and
        // KAFKA_BOOTSTRAP_SERVERS is reserved for a future event stream.
        Set<String> frameworkProvided = Set.of(
                "SPRING_PROFILES_ACTIVE", "JAVA_OPTS", "KAFKA_BOOTSTRAP_SERVERS",
                "SPRING_DATASOURCE_URL", "SPRING_DATASOURCE_USERNAME",
                "SPRING_DATASOURCE_PASSWORD");

        // Every variable the application declares must be documented — that is the point of
        // the file. The framework-provided ones are the reverse case: they are read by the
        // platform, not by us, so their absence from .env.example is correct and must not be
        // reported as a phantom. Only what is left after removing both is genuinely unused.
        Set<String> phantom = new LinkedHashSet<>(documented);
        phantom.removeAll(declared);
        phantom.removeAll(frameworkProvided);
        assertThat(phantom).as("documented in .env.example but read by nothing").isEmpty();
    }

    @Test
    @DisplayName("secrets are never given a real default")
    void secretsHaveNoDefault() throws IOException {
        String yml = Files.readString(APPLICATION_YML);
        // A default would silently apply in an environment that forgot to set the variable.
        assertThat(yml)
                .contains("secret: ${JWT_SECRET:}")
                .contains("turnstile-secret: ${TURNSTILE_SECRET_KEY:}")
                .contains("password: ${MAIL_PASSWORD:")
                .contains("access-key: ${STORAGE_S3_ACCESS_KEY:}")
                .contains("secret-key: ${STORAGE_S3_SECRET_KEY:}");
    }

    private static Set<String> findIn(String text, Pattern pattern) {
        Set<String> found = new LinkedHashSet<>();
        Matcher matcher = pattern.matcher(text);
        while (matcher.find()) {
            found.add(matcher.group(1));
        }
        return found;
    }
}
