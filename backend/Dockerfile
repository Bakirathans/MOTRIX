# Stage 1: Build Spring Boot JAR with Maven & Java 21
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /workspace
COPY pom.xml .
RUN mvn -B dependency:go-offline
COPY src ./src
RUN mvn -B package -DskipTests

# Stage 2: Minimal Java 21 JRE Runtime
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

# Create non-root user and writable SQLite data directory
RUN addgroup -S bolbahi && adduser -S bolbahi -G bolbahi \
    && mkdir -p /app/data \
    && chown -R bolbahi:bolbahi /app

COPY --from=build /workspace/target/*.jar app.jar
RUN chown bolbahi:bolbahi /app/app.jar

USER bolbahi

ENV SERVER_PORT=8080
ENV BOLBAHI_DB_PATH=/app/data/motrix.db

EXPOSE 8080

HEALTHCHECK --interval=15s --timeout=5s --start-period=25s --retries=3 \
  CMD wget -qO- http://localhost:8080/api/health || exit 1

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
