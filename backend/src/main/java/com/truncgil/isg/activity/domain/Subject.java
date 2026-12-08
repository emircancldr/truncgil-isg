package com.truncgil.isg.activity.domain;

import java.util.UUID;

/** The record a timeline entry or comment belongs to: a report or a work order. */
public record Subject(Type type, UUID id) {

    public enum Type { REPORT, WORK_ORDER }

    public static Subject report(UUID id) {
        return new Subject(Type.REPORT, id);
    }

    public static Subject workOrder(UUID id) {
        return new Subject(Type.WORK_ORDER, id);
    }
}
