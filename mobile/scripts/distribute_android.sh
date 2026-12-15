#!/usr/bin/env bash
# Build a signed release APK and upload it to Firebase App Distribution.
# Passwords are prompted (no echo). Never commit the keystore or service-account JSON.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

ANDROID_KEYSTORE_PATH="${ANDROID_KEYSTORE_PATH:-$HOME/uphaar-upload.jks}"
ANDROID_KEY_ALIAS="${ANDROID_KEY_ALIAS:-uphaar}"
# Actual aliases in project uphaar-3f85b: uphaar-testers, self-test (there is no "testers")
FIREBASE_TESTER_GROUPS="${FIREBASE_TESTER_GROUPS:-uphaar-testers}"
FIREBASE_RELEASE_NOTES="${FIREBASE_RELEASE_NOTES:-Uphaar test build}"
# Production API on Vercel (override with MOBILE_API_BASE_URL if needed)
API_BASE_URL="${MOBILE_API_BASE_URL:-https://www.uphaar.app}"
WEB_BASE_URL="${WEB_BASE_URL:-$API_BASE_URL}"
# From mobile/android/app/google-services.json (safe to default; override if you recreate the app)
FIREBASE_ANDROID_APP_ID="${FIREBASE_ANDROID_APP_ID:-1:655862847264:android:df17d4f7faaf574537e945}"
# Web OAuth client (client_type 3) from the same file — must match API GOOGLE_CLIENT_ID / ADDITIONAL
GOOGLE_CLIENT_ID="${GOOGLE_CLIENT_ID:-655862847264-t4uv4e2fi8pmlcm1ev4isodhjtrst7ji.apps.googleusercontent.com}"

APK_OUT="build/app/outputs/flutter-apk/app-release.apk"

die() { echo "error: $*" >&2; exit 1; }

command -v flutter >/dev/null || die "flutter not on PATH"
command -v keytool >/dev/null || die "keytool not on PATH"
command -v firebase >/dev/null || die "firebase-tools not on PATH (npm i -g firebase-tools)"

[[ -f "$ANDROID_KEYSTORE_PATH" ]] || die "keystore not found: $ANDROID_KEYSTORE_PATH"

echo "Keystore: $ANDROID_KEYSTORE_PATH"
echo "Alias:    $ANDROID_KEY_ALIAS"
echo "API:      $API_BASE_URL"
echo "Firebase: $FIREBASE_ANDROID_APP_ID → groups=$FIREBASE_TESTER_GROUPS"
echo

# Prefer env (CI / agent); otherwise prompt without echoing.
if [[ -z "${ANDROID_KEYSTORE_PASSWORD:-}" ]]; then
  read -r -s -p "ANDROID_KEYSTORE_PASSWORD: " ANDROID_KEYSTORE_PASSWORD
  echo
fi
if [[ -z "${ANDROID_KEY_PASSWORD:-}" ]]; then
  read -r -s -p "ANDROID_KEY_PASSWORD: " ANDROID_KEY_PASSWORD
  echo
fi
[[ -n "$ANDROID_KEYSTORE_PASSWORD" ]] || die "ANDROID_KEYSTORE_PASSWORD is empty"
[[ -n "$ANDROID_KEY_PASSWORD" ]] || die "ANDROID_KEY_PASSWORD is empty"

export ANDROID_KEYSTORE_PATH ANDROID_KEYSTORE_PASSWORD ANDROID_KEY_ALIAS ANDROID_KEY_PASSWORD

echo "Checking store password / alias…"
keytool -list -v \
  -keystore "$ANDROID_KEYSTORE_PATH" \
  -alias "$ANDROID_KEY_ALIAS" \
  -storepass "$ANDROID_KEYSTORE_PASSWORD" >/dev/null \
  || die "store password, path, or alias is wrong"

echo "Checking private-key password…"
# -certreq fails with a padding error when ANDROID_KEY_PASSWORD is wrong
if ! keytool -certreq -alias "$ANDROID_KEY_ALIAS" \
  -keystore "$ANDROID_KEYSTORE_PATH" \
  -storepass "$ANDROID_KEYSTORE_PASSWORD" \
  -keypass "$ANDROID_KEY_PASSWORD" \
  -file /dev/null 2>/dev/null; then
  die "private-key password for alias '$ANDROID_KEY_ALIAS' is wrong (keytool -list can still succeed)"
fi

echo "Building release APK…"
flutter pub get
flutter build apk --release \
  --dart-define="API_BASE_URL=$API_BASE_URL" \
  --dart-define="WEB_BASE_URL=$WEB_BASE_URL" \
  --dart-define="GOOGLE_CLIENT_ID=$GOOGLE_CLIENT_ID"

[[ -f "$APK_OUT" ]] || die "APK missing at $APK_OUT"

# Prefer Android SDK apksigner if present
APKSIGNER=""
for sdk in "${ANDROID_HOME:-}" "${ANDROID_SDK_ROOT:-}" "$HOME/Library/Android/sdk"; do
  [[ -n "$sdk" && -d "$sdk/build-tools" ]] || continue
  latest="$(ls -1 "$sdk/build-tools" | sort -V | tail -n 1)"
  candidate="$sdk/build-tools/$latest/apksigner"
  if [[ -x "$candidate" ]]; then
    APKSIGNER="$candidate"
    break
  fi
done

if [[ -n "$APKSIGNER" ]]; then
  echo "Verifying APK signature…"
  "$APKSIGNER" verify --verbose --print-certs "$APK_OUT"
else
  echo "warning: apksigner not found; skipping signature verify" >&2
fi

echo "Uploading to Firebase App Distribution…"
# Prefer service account if set; otherwise interactive firebase login
if [[ -n "${GOOGLE_APPLICATION_CREDENTIALS:-}" && ! -f "$GOOGLE_APPLICATION_CREDENTIALS" ]]; then
  die "GOOGLE_APPLICATION_CREDENTIALS is set but file missing: $GOOGLE_APPLICATION_CREDENTIALS"
fi

firebase appdistribution:distribute "$APK_OUT" \
  --app "$FIREBASE_ANDROID_APP_ID" \
  --groups "$FIREBASE_TESTER_GROUPS" \
  --release-notes "$FIREBASE_RELEASE_NOTES"

echo
echo "Done. APK: $ROOT/$APK_OUT"
echo "Testers in group '$FIREBASE_TESTER_GROUPS' should get the Firebase invite."
echo "If distribute-to-groups 404s, list aliases with: firebase appdistribution:group:list --project uphaar-3f85b"
