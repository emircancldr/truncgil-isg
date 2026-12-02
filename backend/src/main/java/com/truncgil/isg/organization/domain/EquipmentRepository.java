package com.truncgil.isg.organization.domain;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Persistence port for {@link Equipment}. Implemented in the infrastructure layer. */
public interface EquipmentRepository {

    <S extends Equipment> S save(S entity);

    Optional<Equipment> findById(UUID id);

    Optional<Equipment> findByQrCode(String qrCode);

    List<Equipment> findByLocationId(UUID locationId);
}
