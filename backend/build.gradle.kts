plugins {
    java
    checkstyle
    jacoco
    id("org.springframework.boot") version "4.2.0"
    id("io.spring.dependency-management") version "1.1.7"
    id("org.sonarqube") version "7.6.0.18749"
}

group = "com.truncgil"
// The same number as the web panel and the mobile app (mobile/src/features/about/version.test.ts).
version = "0.1.0"
description = "Truncgil ISG reporting API"

java {
    toolchain {
        languageVersion = JavaLanguageVersion.of(25)
    }
}

repositories {
    mavenCentral()
}

// Resolved versions are pinned in gradle.lockfile; refresh with: ./gradlew dependencies --write-locks
dependencyLocking {
    lockAllConfigurations()
}

val springModulithVersion = "2.2.0"
val springdocVersion = "3.2.1"
val archunitVersion = "1.5.1"
val bucket4jVersion = "8.23.0"
val poiVersion = "6.0.0"
val commonsCsvVersion = "1.14.1"
val awsSdkVersion = "2.59.16"
val tikaVersion = "4.2.0"
val commonsImagingVersion = "1.0.0-alpha6"
val thumbnailatorVersion = "0.4.21"
val shedlockVersion = "7.12.0"
val openPdfVersion = "4.0.0"
val zxingVersion = "3.5.4"

dependencies {
    implementation("org.springframework.boot:spring-boot-starter-actuator")
    implementation("org.springframework.boot:spring-boot-starter-data-jpa")
    implementation("org.springframework.boot:spring-boot-starter-flyway")
    implementation("org.springframework.boot:spring-boot-starter-mail")
    implementation("org.springframework.boot:spring-boot-starter-security")
    implementation("org.springframework.boot:spring-boot-starter-security-oauth2-resource-server")
    implementation("org.springframework.boot:spring-boot-starter-validation")
    implementation("org.springframework.boot:spring-boot-starter-webmvc")
    implementation("org.flywaydb:flyway-database-postgresql")
    implementation("org.hibernate.orm:hibernate-spatial")
    implementation("org.springframework.modulith:spring-modulith-starter-core")
    implementation("org.springframework.modulith:spring-modulith-starter-jdbc")
    implementation("org.springdoc:springdoc-openapi-starter-webmvc-ui:$springdocVersion")
    implementation("com.bucket4j:bucket4j_jdk17-core:$bucket4jVersion")
    implementation("com.github.ben-manes.caffeine:caffeine")
    implementation("org.apache.poi:poi-ooxml:$poiVersion")
    implementation("org.apache.commons:commons-csv:$commonsCsvVersion")
    implementation("com.github.librepdf:openpdf:$openPdfVersion")
    // Liberation Sans, embedded in PDFs so Turkish letters (ş, ğ, ı, İ) print correctly.
    implementation("com.github.librepdf:openpdf-fonts-extra:$openPdfVersion")
    implementation("com.google.zxing:core:$zxingVersion")
    implementation(platform("software.amazon.awssdk:bom:$awsSdkVersion"))
    implementation("software.amazon.awssdk:s3") {
        // The default Netty and Apache HTTP clients are replaced by the JDK based one below.
        exclude(group = "software.amazon.awssdk", module = "netty-nio-client")
        exclude(group = "software.amazon.awssdk", module = "apache-client")
    }
    implementation("software.amazon.awssdk:url-connection-client")
    implementation("org.apache.tika:tika-core:$tikaVersion")
    implementation("org.apache.commons:commons-imaging:$commonsImagingVersion")
    implementation("net.coobird:thumbnailator:$thumbnailatorVersion")
    implementation("net.javacrumbs.shedlock:shedlock-spring:$shedlockVersion")
    implementation("net.javacrumbs.shedlock:shedlock-provider-jdbc-template:$shedlockVersion")
    runtimeOnly("io.micrometer:micrometer-registry-prometheus")
    runtimeOnly("org.postgresql:postgresql")
    runtimeOnly("org.springframework.modulith:spring-modulith-actuator")

    testImplementation("org.springframework.boot:spring-boot-starter-actuator-test")
    testImplementation("org.springframework.boot:spring-boot-starter-data-jpa-test")
    testImplementation("org.springframework.boot:spring-boot-starter-flyway-test")
    testImplementation("org.springframework.boot:spring-boot-starter-security-test")
    testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
    testImplementation("org.springframework.boot:spring-boot-testcontainers")
    testImplementation("org.springframework.modulith:spring-modulith-starter-test")
    testImplementation("org.testcontainers:testcontainers-junit-jupiter")
    testImplementation("org.testcontainers:testcontainers-postgresql")
    testImplementation("com.tngtech.archunit:archunit-junit5:$archunitVersion")
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

dependencyManagement {
    imports {
        mavenBom("org.springframework.modulith:spring-modulith-bom:$springModulithVersion")
    }
}

springBoot {
    buildInfo()
}

tasks.withType<Test> {
    useJUnitPlatform()
    finalizedBy(tasks.jacocoTestReport)
    // OpenApiContractTest compares the served contract with this file; OPENAPI_UPDATE=true
    // rewrites it. Both are inputs, so changing either runs the tests again.
    inputs.files("../docs/api/openapi.yaml").withPropertyName("openApiContract")
    inputs.property("openApiUpdate", providers.environmentVariable("OPENAPI_UPDATE").orElse(""))
}

jacoco {
    toolVersion = "0.8.16"
}

tasks.jacocoTestReport {
    reports {
        xml.required = true
    }
}

// File length rule: warn above 200 lines, never fail the build; test sources are exempt.
checkstyle {
    toolVersion = "14.5.0"
    configFile = file("config/checkstyle/checkstyle.xml")
    isShowViolations = true
}

tasks.named("checkstyleTest") {
    enabled = false
}

sonar {
    properties {
        property("sonar.projectKey", "emircancldr_truncgil-isg")
        property("sonar.organization", "emircancldr")
        property("sonar.host.url", "https://sonarcloud.io")
        // Fail the CI job when the quality gate fails (implementation plan, section 15.3).
        property("sonar.qualitygate.wait", "true")
    }
}
