# ---------- 1. Compilation ----------
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /src
COPY pom.xml .
RUN mvn -q -B dependency:go-offline
COPY src ./src
RUN mvn -q -B package -DskipTests

# ---------- 2. Exécution ----------
FROM eclipse-temurin:17-jre
WORKDIR /app
# Utilisateur sans droits root
RUN useradd --system --uid 1001 ezzitouna && mkdir -p /app/images && chown -R ezzitouna /app
COPY --from=build /src/target/*.jar /app/app.jar
USER ezzitouna
# Images (logos, produits) : à garder dans un volume
VOLUME ["/app/images"]
EXPOSE 8081
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "/app/app.jar"]
