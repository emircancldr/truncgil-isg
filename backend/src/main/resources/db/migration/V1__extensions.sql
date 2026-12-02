-- Spatial types for positions and areas (WGS 84).
CREATE EXTENSION IF NOT EXISTS postgis;
-- Hierarchical labels for the location tree.
CREATE EXTENSION IF NOT EXISTS ltree;
-- Trigram similarity for fuzzy text search.
CREATE EXTENSION IF NOT EXISTS pg_trgm;
