package com.truncgil.isg.organization;

import java.util.UUID;

/** Minimal unit data other modules may read. */
public record UnitRef(UUID id, String code, String name, boolean active) {
}
