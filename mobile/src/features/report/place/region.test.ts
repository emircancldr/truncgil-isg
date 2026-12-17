import { backOnSites, closeUp, regionOf, toLatLng, toLngLat } from "./region";

const bounds: Parameters<typeof regionOf>[0] = [
  [37.3, 37.0],
  [37.4, 37.1],
];

it("swaps the order of the coordinates", () => {
  expect(toLatLng([37.3, 37.0])).toEqual({ latitude: 37.0, longitude: 37.3 });
  expect(toLngLat({ latitude: 37.0, longitude: 37.3 })).toEqual([37.3, 37.0]);
});

it("leaves a view on the site alone", () => {
  expect(backOnSites(closeUp([37.35, 37.05]), bounds)).toBeNull();
  expect(backOnSites(regionOf(bounds), bounds)).toBeNull();
});

it("brings back a view that was dragged off the site, at the same zoom", () => {
  expect(backOnSites(closeUp([38, 37.05]), bounds)).toEqual(closeUp([37.4, 37.05]));
});

it("brings back a view that was zoomed out too far", () => {
  const back = backOnSites({ ...regionOf(bounds), latitudeDelta: 5, longitudeDelta: 5 }, bounds);
  expect(back?.latitudeDelta).toBeCloseTo(0.1);
});
