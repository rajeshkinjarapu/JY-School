// Centralized school branding (white-label config for the Expo mobile app).
// Override at build time with Expo public env vars:
//   EXPO_PUBLIC_SCHOOL_NAME / EXPO_PUBLIC_SCHOOL_SHORT_NAME
const env = process.env as Record<string, string | undefined>;

export const SCHOOL_NAME =
  (env.EXPO_PUBLIC_SCHOOL_NAME || "").trim() || "SRI VENKATESWARA JY SCHOOL";

export const SCHOOL_SHORT_NAME =
  (env.EXPO_PUBLIC_SCHOOL_SHORT_NAME || "").trim() || "JY SCHOOL";
