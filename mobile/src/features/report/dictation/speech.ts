import { requireOptionalNativeModule } from "expo";
import type { ExpoSpeechRecognitionModule } from "expo-speech-recognition";

/**
 * The phone's speech recogniser, or null where the app was built without it (Expo Go). The package
 * itself throws there as soon as it is imported, so only its types are.
 */
export const speech =
  requireOptionalNativeModule<typeof ExpoSpeechRecognitionModule>("ExpoSpeechRecognition");
