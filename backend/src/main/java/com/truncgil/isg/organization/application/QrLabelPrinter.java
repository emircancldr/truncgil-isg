package com.truncgil.isg.organization.application;

import java.util.List;

/** Lays QR labels out on A4 pages as PDF. */
public interface QrLabelPrinter {

    byte[] print(List<QrLabel> labels);
}
