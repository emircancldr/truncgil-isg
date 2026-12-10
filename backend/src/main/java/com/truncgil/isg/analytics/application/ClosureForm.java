package com.truncgil.isg.analytics.application;

import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

/**
 * Everything printed on a work order closure form (implementation plan, FR-RPR-04).
 *
 * @param before photos of the reports behind the work order
 * @param after repair evidence photos
 */
public record ClosureForm(Header header, List<Photo> before, List<Photo> after,
        List<Event> timeline, Instant generatedAt) {

    /**
     * @param holdMinutes time spent on hold; the due dates keep running meanwhile
     * @param openedBy OHS specialist who opened the work order
     * @param closedBy OHS specialist who verified the repair and closed it
     */
    public record Header(UUID id, String woNo, String title, String description, String status,
            String priority, UUID unitId, String unit, String assignee, String category,
            String location, String equipment, String reportNos, String interimMeasure,
            String resolutionNote, Instant createdAt, String openedBy, Instant responseDueAt,
            Instant startedAt, Instant resolutionDueAt, Instant resolvedAt, Instant closedAt,
            String closedBy, long holdMinutes, int reopenCount) {

        public boolean closed() {
            return "CLOSED".equals(status);
        }
    }

    /** A JPEG thumbnail, at most 400 pixels wide or high. Compared by the image's bytes. */
    public record Photo(byte[] jpeg, Instant takenAt) {

        @Override
        public boolean equals(Object other) {
            return other instanceof Photo(byte[] otherJpeg, Instant otherTakenAt)
                    && Arrays.equals(jpeg, otherJpeg) && Objects.equals(takenAt, otherTakenAt);
        }

        @Override
        public int hashCode() {
            return 31 * Arrays.hashCode(jpeg) + Objects.hashCode(takenAt);
        }

        @Override
        public String toString() {
            return "Photo[jpeg=" + jpeg.length + " bytes, takenAt=" + takenAt + "]";
        }
    }

    /** A timeline entry in Turkish: what happened, who did it and the reason or note given. */
    public record Event(Instant at, String label, String actor, String note) {
    }
}
