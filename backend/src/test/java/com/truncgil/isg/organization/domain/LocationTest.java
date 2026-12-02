package com.truncgil.isg.organization.domain;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class LocationTest {

    private final Site site = new Site("IST-01", "İstanbul Fabrikası");

    @Test
    void rootPathIsItsOwnLabel() {
        Location building = Location.root(site, "B1", "Ana Bina", LocationType.BUILDING);

        assertThat(building.getPath()).matches("[0-9a-f]{32}");
        assertThat(building.getSiteId()).isEqualTo(site.getId());
        assertThat(building.getParentId()).isNull();
    }

    @Test
    void childPathExtendsParentPath() {
        Location building = Location.root(site, "B1", "Ana Bina", LocationType.BUILDING);
        Location floor = building.child("B1-K1", "1. Kat", LocationType.FLOOR);
        Location room = floor.child("B1-K1-01", "Kompresör Odası", LocationType.ROOM);

        assertThat(floor.getParentId()).isEqualTo(building.getId());
        assertThat(floor.getSiteId()).isEqualTo(site.getId());
        assertThat(room.getPath()).startsWith(floor.getPath() + ".").contains(building.getPath());
        assertThat(room.getPath().split("\\.")).hasSize(3);
    }

    @Test
    void knowsItsDescendants() {
        Location building = Location.root(site, "B1", "Ana Bina", LocationType.BUILDING);
        Location floor = building.child("B1-K1", "1. Kat", LocationType.FLOOR);
        Location other = Location.root(site, "B2", "Depo", LocationType.BUILDING);

        assertThat(building.isAncestorOf(floor)).isTrue();
        assertThat(floor.isAncestorOf(building)).isFalse();
        assertThat(other.isAncestorOf(floor)).isFalse();
        assertThat(building.isAncestorOf(building)).isFalse();
    }
}
