set -eu
npm install --no-save --ignore-scripts firebase@10.14.1
python -m pip install playwright==1.55.0
python -m playwright install --with-deps chromium
export FIRESTORE_JAR=$(mktemp)
curl -fsSL --retry 3 https://storage.googleapis.com/firebase-preview-drop/emulator/cloud-firestore-emulator-v1.19.8.jar -o "$FIRESTORE_JAR"
echo "9d43599ed6151199e8d604dc87fac51218e49e5f3a48519b1ae560bbe5e3382d  $FIRESTORE_JAR" | sha256sum -c -
bash tests/release/check.sh
