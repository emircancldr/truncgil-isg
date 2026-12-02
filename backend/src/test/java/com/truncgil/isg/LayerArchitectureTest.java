package com.truncgil.isg;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;

import com.tngtech.archunit.core.domain.JavaClasses;
import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.core.importer.ImportOption;
import org.junit.jupiter.api.Test;

/**
 * Layer rules inside every module: dependencies point inwards (api, application, domain) and
 * the domain stays free of Spring. Infrastructure implements domain ports.
 */
class LayerArchitectureTest {

    private static final String ROOT = "com.truncgil.isg";
    private static final String API = ROOT + "..api..";
    private static final String APPLICATION = ROOT + "..application..";
    private static final String DOMAIN = ROOT + "..domain..";
    private static final String INFRASTRUCTURE = ROOT + "..infrastructure..";

    private static final JavaClasses CLASSES = new ClassFileImporter()
            .withImportOption(ImportOption.Predefined.DO_NOT_INCLUDE_TESTS)
            .importPackages(ROOT);

    @Test
    void domainDoesNotDependOnOuterLayers() {
        noClasses().that().resideInAPackage(DOMAIN)
                .should().dependOnClassesThat().resideInAnyPackage(API, APPLICATION, INFRASTRUCTURE)
                .allowEmptyShould(true)
                .check(CLASSES);
    }

    @Test
    void domainDoesNotDependOnSpring() {
        noClasses().that().resideInAPackage(DOMAIN)
                .should().dependOnClassesThat().resideInAPackage("org.springframework..")
                .allowEmptyShould(true)
                .check(CLASSES);
    }

    @Test
    void applicationDoesNotDependOnApiOrInfrastructure() {
        noClasses().that().resideInAPackage(APPLICATION)
                .should().dependOnClassesThat().resideInAnyPackage(API, INFRASTRUCTURE)
                .allowEmptyShould(true)
                .check(CLASSES);
    }

    @Test
    void apiDoesNotDependOnInfrastructure() {
        noClasses().that().resideInAPackage(API)
                .should().dependOnClassesThat().resideInAPackage(INFRASTRUCTURE)
                .allowEmptyShould(true)
                .check(CLASSES);
    }
}
