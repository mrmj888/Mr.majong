set -eu
for f in assets/js/*.js; do node --check "$f"; done
python tests/release/mobile.py
java -jar "$FIRESTORE_JAR" --host 127.0.0.1 --port 8464 --project_id demo-erp --rules tests/release/emulator.rules >emulator.log 2>&1 &
pid=$!
trap 'kill "$pid" || true' EXIT
for i in $(seq 1 30); do if curl -fsS http://127.0.0.1:8464 >/dev/null 2>&1; then break; fi; sleep 1; done
python tests/release/orders.py
if grep -q '1000 expressions' emulator.log; then exit 1; fi
