package com.truncgil.isg.workorder.domain;

/** Why work is paused; OTHER needs a note. */
public enum HoldReason {
    MATERIAL,
    APPROVAL,
    CONTRACTOR,
    PRODUCTION_STOP,
    OTHER
}
