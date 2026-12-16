/** The build-time variables the app reads; Expo replaces them with their values. */
declare const process: { env: { EXPO_PUBLIC_API_URL?: string } };

/** Metro turns an imported image into a reference for <Image source>. */
declare module "*.png" {
  const source: import("react-native").ImageSourcePropType;
  export default source;
}
