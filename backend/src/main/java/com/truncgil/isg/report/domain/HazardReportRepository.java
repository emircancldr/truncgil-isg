package com.truncgil.isg.report.domain;

import java.util.Optional;
import java.util.UUID;

/** Persistence port for {@link HazardReport}. Implemented in the infrastructure layer. */
public interface HazardReportRepository {

    <S extends HazardReport> S saveAndFlush(S entity);

    Optional<HazardReport> findById(UUID id);

    Optional<HazardReport> findByClientRequestId(UUID clientRequestId);
}
