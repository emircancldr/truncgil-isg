package com.truncgil.isg.organization.application;

/**
 * One printed QR label.
 *
 * @param payload text encoded in the QR symbol: the code, or a link to it when a base URL is set
 * @param subtitle where the location or equipment is
 */
public record QrLabel(String code, String payload, String title, String subtitle) {
}
