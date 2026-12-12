package com.truncgil.isg.organization.api;

import com.truncgil.isg.organization.application.CatalogService;
import com.truncgil.isg.organization.application.CatalogViews.CatalogArea;
import com.truncgil.isg.organization.application.CatalogViews.CatalogCategory;
import com.truncgil.isg.organization.application.CatalogViews.CatalogEquipment;
import com.truncgil.isg.organization.application.CatalogViews.CatalogSite;
import com.truncgil.isg.organization.application.CatalogViews.CatalogUnit;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Reference data the report form and the map need, for everyone who may report; the unit list is
 * for OHS specialists, who send work orders to units, and for readers of every unit's analytics,
 * who filter by unit.
 */
@RestController
@RequestMapping("/api/v1/catalog")
@PreAuthorize("hasAuthority('report.create')")
@Tag(name = "Catalog", description = "Active sites, areas, categories, equipment and units for"
        + " reports, triage and the map")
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

    @GetMapping("/areas")
    @Operation(operationId = "listCatalogAreas",
            summary = "Active locations with a drawn area, parents first, for the map layers")
    List<CatalogArea> areas() {
        return service.areas();
    }

    @GetMapping("/categories")
    @Operation(operationId = "listCatalogCategories",
            summary = "Active hazard categories with the unit and priority they suggest")
    List<CatalogCategory> categories() {
        return service.categories();
    }

    @GetMapping("/equipment")
    @Operation(operationId = "searchCatalogEquipment",
            summary = "Up to 20 active pieces of equipment whose code or name contains q")
    List<CatalogEquipment> equipment(@RequestParam(defaultValue = "") String q) {
        return service.equipment(q);
    }

    @GetMapping("/units")
    @PreAuthorize("hasAnyAuthority('report.review', 'analytics.read.all')")
    @Operation(operationId = "listCatalogUnits", summary = "Active units to send work orders to")
    List<CatalogUnit> units() {
        return service.units();
    }
}
