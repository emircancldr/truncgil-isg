package com.truncgil.isg.user.application;

import com.truncgil.isg.user.domain.AppUser;
import com.truncgil.isg.user.domain.UserStatus;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

/** User search. Implemented by the JPA repository. */
public interface UserQueries {

    /** @param pattern lower case {@code LIKE} pattern for name, employee number and e-mail */
    Page<AppUser> search(String pattern, UserStatus status, UUID unitId, String roleCode,
            Pageable pageable);

    /** Ids of every user that matches, for bulk operations. */
    List<UUID> searchIds(String pattern, UserStatus status, UUID unitId, String roleCode);
}
