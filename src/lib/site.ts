/** Canonical public site. Prefer env so preview/prod can differ. */
export function siteOrigin() {
  const fromEnv =
    process.env.APP_WEB_ORIGIN?.trim() ||
    process.env.NEXT_PUBLIC_APP_WEB_URL?.trim() ||
    "";
  if (fromEnv) return fromEnv.replace(/\/$/, "");
  // Production serves on www; apex redirects here.
  return "https://www.uphaar.app";
}

/** Android tester / store download. Empty means “coming soon” on the landing page. */
export function androidDownloadUrl() {
  return (
    process.env.NEXT_PUBLIC_ANDROID_DOWNLOAD_URL?.trim() ||
    "https://appdistribution.firebase.google.com/testerapps/1:655862847264:android:df17d4f7faaf574537e945"
  );
}

export function playStoreUrl() {
  return process.env.NEXT_PUBLIC_PLAY_STORE_URL?.trim() || "";
}

export function testFlightUrl() {
  return process.env.NEXT_PUBLIC_TESTFLIGHT_URL?.trim() || "";
}
