package com.truncgil.isg.settings.application;

/**
 * The company as every signed-in user sees it.
 *
 * @param name null while no administrator has given one
 * @param logoVersion changes with every upload, so clients can cache the picture under it; null
 *     without a logo
 */
public record CompanyView(String name, String logoVersion) {
}
