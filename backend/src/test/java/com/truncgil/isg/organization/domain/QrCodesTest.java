package com.truncgil.isg.organization.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.HashSet;
import java.util.Set;
import org.junit.jupiter.api.Test;

class QrCodesTest {

    @Test
    void codesHaveThePrefixAndNoLookAlikeCharacters() {
        Set<String> codes = new HashSet<>();
        for (int i = 0; i < 1000; i++) {
            codes.add(QrCodes.newCode(QrCodes.EQUIPMENT_PREFIX));
        }

        assertThat(codes).hasSize(1000)
                .allMatch(code -> code.matches("E-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{10}"));
    }

    @Test
    void pathIdsListAncestorsFromTheRoot() {
        Site site = new Site("IST-01", "İstanbul Fabrikası");
        Location building = Location.root(site, "B1", "Ana Bina", LocationType.BUILDING);
        Location floor = building.child("B1-K1", "1. Kat", LocationType.FLOOR);

        assertThat(floor.pathIds()).containsExactly(building.getId(), floor.getId());
        assertThat(floor.depth()).isEqualTo(2);
    }
}
