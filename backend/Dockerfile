# syntax=docker/dockerfile:1

# =====================================================================
# Build stage.
#
# The base is Maven's own published image, not a bare JDK with Maven installed by hand.
# An earlier revision did the latter and could never build: eclipse-temurin:21-jdk-alpine
# contains a JDK and nothing else, and hand-installing a tarball at build time put a shell
# script with its own download, mirror and checksum failure modes between the developer and
# a working image. This image is maintained upstream, is the same 3.9.x line, and runs on
# Java 21. The floating patch digit inside 3.9 is deliberate: patch releases are bugfixes.
# =====================================================================
FROM maven:3.9-eclipse-temurin-21-alpine AS build

WORKDIR /build

# Copy only the POM first so dependency resolution is cached across source changes.
# Explicit id is required by Railway's Docker builder; both steps share this cache.
COPY pom.xml .
RUN --mount=type=cache,id=m2,target=/root/.m2 mvn -B -q dependency:go-offline

COPY src ./src
RUN --mount=type=cache,id=m2,target=/root/.m2 mvn -B -q clean package -DskipTests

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
