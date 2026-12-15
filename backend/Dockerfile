# syntax=docker/dockerfile:1
# The API image. Build from the backend folder: docker build -t isg-api backend

FROM eclipse-temurin:25-jdk AS build
WORKDIR /src
COPY gradlew settings.gradle.kts build.gradle.kts gradle.lockfile ./
COPY gradle gradle
COPY config config
# Dependencies first: this layer stays cached until the build files change.
RUN --mount=type=cache,target=/root/.gradle ./gradlew --no-daemon --quiet dependencies > /dev/null
COPY src/main src/main
RUN --mount=type=cache,target=/root/.gradle ./gradlew --no-daemon --quiet bootJar \
 && cp build/libs/isg-*.jar app.jar \
 && java -Djarmode=tools -jar app.jar extract --layers --destination /extracted

FROM eclipse-temurin:25-jre
# curl for the health check; the base image has neither curl nor wget.
RUN apt-get update \
 && apt-get install -y --no-install-recommends curl \
 && rm -rf /var/lib/apt/lists/* \
 && useradd --system --no-create-home --uid 10001 isg
WORKDIR /app
# Spring Boot layers, least often changed first, so a code change ships only the last one.
COPY --from=build /extracted/dependencies/ ./
COPY --from=build /extracted/spring-boot-loader/ ./
COPY --from=build /extracted/snapshot-dependencies/ ./
COPY --from=build /extracted/application/ ./
USER isg
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=5s --start-period=60s --retries=12 \
  CMD curl -sf http://127.0.0.1:8080/actuator/health || exit 1
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "app.jar"]
