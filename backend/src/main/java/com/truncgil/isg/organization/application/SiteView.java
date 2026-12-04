package com.truncgil.isg.organization.application;

import com.truncgil.isg.organization.domain.Site;
import com.truncgil.isg.shared.domain.GeoJson;
import java.util.UUID;

public record SiteView(UUID id, String code, String name, String address,
        GeoJson.MultiPolygonShape boundary, boolean active, Integer version) {

    static SiteView of(Site site) {
        return new SiteView(site.getId(), site.getCode(), site.getName(), site.getAddress(),
                GeoJson.MultiPolygonShape.of(site.getBoundary()), site.isActive(),
                site.getVersion());
    }
}
