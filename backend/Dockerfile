# syntax=docker/dockerfile:1

# =====================================================================
# Build stage — pinned to the JDK version the project targets.
# =====================================================================
FROM eclipse-temurin:21-jdk-alpine AS build

# eclipse-temurin:*-jdk-alpine ships a JDK and nothing else — no Maven. Installed here at a
# pinned version rather than taken from the Alpine repository, so a rebuild in six months
# produces the same build as today.
# The Apache checksum file is "<hash>  <filename>", which is exactly what `sha512sum -c`
# expects, so the archive keeps its published name and verification needs no rewriting.
ARG MAVEN_VERSION=3.9.16
RUN set -eux; \
    apk add --no-cache curl tar; \
    base="https://archive.apache.org/dist/maven/maven-3/${MAVEN_VERSION}/binaries"; \
    archive="apache-maven-${MAVEN_VERSION}-bin.tar.gz"; \
    curl -fsSL -o "/tmp/${archive}" "\${base}/\${archive}"; \
    curl -fsSL -o "/tmp/\${archive}.sha512" "\${base}/\${archive}.sha512"; \
    cd /tmp; \
    sha512sum -c "\${archive}.sha512"; \
    tar -xzf "\${archive}" -C /opt; \
    ln -s "/opt/apache-maven-${MAVEN_VERSION}/bin/mvn" /usr/local/bin/mvn; \
    rm -f "/tmp/\${archive}" "/tmp/\${archive}.sha512"; \
    mvn -v

WORKDIR /build

# Copy only the POM first so dependency resolution is cached across source changes.
COPY pom.xml .
RUN --mount=type=cache,target=/root/.m2 mvn -B -q dependency:go-offline

COPY src ./src
RUN --mount=type=cache,target=/root/.m2 mvn -B -q clean package -DskipTests

# =====================================================================
# Runtime stage — JRE only, non-root, read-only-ish filesystem.
# =====================================================================
FROM eclipse-temurin:21-jre-alpine

# A dedicated unprivileged user: the process never needs to write outside its storage volume,
# so it should not be able to, even if the application is compromised.
RUN addgroup -S app && adduser -S -G app app

WORKDIR /app

# Writable location for LOCAL storage. Mount a volume here in production; a container restart
# without one loses every uploaded file.
RUN mkdir -p /app/storage/uploads && chown -R app:app /app

COPY --from=build --chown=app:app /build/target/ngo-platform-api.jar /app/application.jar

USER app

# Sensible container defaults; override any of these with real environment variables.
ENV JAVA_OPTS="-XX:MaxRAMPercentage=75 -XX:+UseContainerSupport" \
    SPRING_PROFILES_ACTIVE=prod \
    SERVER_PORT=8080 \
    STORAGE_LOCAL_ROOT=/app/storage/uploads

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
    CMD wget -qO- http://127.0.0.1:8080/actuator/health | grep -q '"status":"UP"' || exit 1

ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar /app/application.jar"]
