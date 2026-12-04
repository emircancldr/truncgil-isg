package com.truncgil.isg.media.infrastructure;

import com.truncgil.isg.media.domain.Attachment;
import com.truncgil.isg.media.domain.AttachmentRepository;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface AttachmentJpaRepository extends JpaRepository<Attachment, UUID>, AttachmentRepository {

    @Override
    @Query("""
            select a from Attachment a
            where a.status <> com.truncgil.isg.media.domain.AttachmentStatus.LINKED
              and a.createdAt < :cutoff
            order by a.createdAt
            limit 500""")
    List<Attachment> findUnlinkedCreatedBefore(@Param("cutoff") Instant cutoff);

    @Override
    @Modifying
    @Query("update Attachment a set a.thumbnailKey = :key where a.id = :id")
    int updateThumbnailKey(@Param("id") UUID id, @Param("key") String thumbnailKey);

    @Override
    @Modifying
    @Query("""
            delete from Attachment a
            where a.id = :id
              and a.status <> com.truncgil.isg.media.domain.AttachmentStatus.LINKED""")
    int deleteIfUnlinked(@Param("id") UUID id);
}
