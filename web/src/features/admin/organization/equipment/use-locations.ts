import {
  getGetLocationTreeQueryOptions,
  useListSites,
  type LocationView,
  type SiteView,
} from "@isg/api-client";
import { useQueries } from "@tanstack/react-query";

export type SiteLocations = { site: SiteView; locations: readonly LocationView[] };

/** Every site with its locations; the API lists locations one site at a time. */
export function useLocations() {
  const sites = useListSites();
  const list = sites.data?.data ?? [];
  const trees = useQueries({
    queries: list.map(({ id = "" }) => getGetLocationTreeQueryOptions({ siteId: id })),
  });
  return {
    bySite: list.map((site, i): SiteLocations => ({ site, locations: trees[i]?.data?.data ?? [] })),
    ready: sites.isSuccess && trees.every((tree) => tree.isSuccess),
    failed: sites.isError || trees.some((tree) => tree.isError),
  };
}
