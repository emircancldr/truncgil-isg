package com.truncgil.isg.organization.api;

import com.truncgil.isg.organization.application.CatalogService;
import com.truncgil.isg.organization.application.CatalogViews.CatalogCategory;
import com.truncgil.isg.organization.application.CatalogViews.CatalogEquipment;
import com.truncgil.isg.organization.application.CatalogViews.CatalogSite;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Reference data the report form needs, for everyone who may report. */
@RestController
@RequestMapping("/api/v1/catalog")
@PreAuthorize("hasAuthority('report.create')")
@Tag(name = "Catalog", description = "Active sites, categories and equipment for the report form")
class CatalogController {

    private final CatalogService service;

    CatalogController(CatalogService service) {
        this.service = service;
    }

    @GetMapping("/sites")
    @Operation(operationId = "listCatalogSites",
            summary = "Active sites with their boundary and map centre")
    List<CatalogSite> sites() {
        return service.sites();
    }

    @GetMapping("/categories")
    @Operation(operationId = "listCatalogCategories", summary = "Active hazard categories")
    List<CatalogCategory> categories() {
        return service.categories();
    }

    @GetMapping("/equipment")
    @Operation(operationId = "searchCatalogEquipment",
            summary = "Up to 20 active pieces of equipment whose code or name contains q")
    List<CatalogEquipment> equipment(@RequestParam(defaultValue = "") String q) {
        return service.equipment(q);
    }
}
