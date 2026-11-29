#!/usr/bin/env bash
# চালানোর আগে: অন্য টার্মিনালে `pnpm dev` চালু থাকতে হবে

B="${BASE:-http://localhost:3000/api/v1}"
OUT="TEST_REPORT.md"
D="30-11-2026"
Q="latitude=22.3569&longitude=91.7832&method=1"
: > "$OUT"

h()   { printf '\n## %s\n' "$1" >> "$OUT"; }
exp() { printf '\n**প্রত্যাশা:** %s\n' "$1" >> "$OUT"; }

run() {  # শিরোনাম, কমান্ড
  printf '\n### %s\n\n```\n$ %s\n' "$1" "$2" >> "$OUT"
  eval "$2" >> "$OUT" 2>&1
  printf '\n```\n' >> "$OUT"
}

req() {  # শিরোনাম, URL
  printf '\n### %s\n\n`%s`\n\n```\n' "$1" "$2" >> "$OUT"
  curl -s -o /tmp/tr_body.txt \
    -w 'status=%{http_code} type=%{content_type} time=%{time_total}s\n' "$2" >> "$OUT"
  head -c 1500 /tmp/tr_body.txt >> "$OUT"
  printf '\n```\n' >> "$OUT"
}

printf '# টেস্ট রিপোর্ট\n' >> "$OUT"
run "তারিখ ও টুল ভার্সন" "date; date -u; node -v; pnpm -v"

# ---------- ১. স্ট্যাটিক চেক ----------
h "১. স্ট্যাটিক চেক"
exp "tsc ও lint এ কোনো error নেই"
run "tsc" "pnpm exec tsc --noEmit --incremental false 2>&1 | tail -20"
run "lint" "pnpm lint 2>&1 | tail -20"
run "git status" "git status --short"

# ---------- ২. সফল রিকোয়েস্ট ----------
h "২. সফল রিকোয়েস্ট"
exp "সবগুলো 200, type=application/json"
for r in "" "/wajib" "/nafl" "/haram" "/siyam"; do
  req "timings$r" "$B/timings$r?$Q&date=$D&school=hanafi"
done
req "health" "$B/health"

# ---------- ৩. ভুল ইনপুট ----------
h "৩. ভুল ইনপুট"
exp "সবগুলো 400, type=application/problem+json, errors এ সঠিক param"
req "latitude abc"      "$B/timings?latitude=abc&longitude=91.7&date=$D"
req "latitude খালি"     "$B/timings?latitude=&longitude=91.7&date=$D"
req "latitude নেই"      "$B/timings?longitude=91.7&date=$D"
req "longitude 181"     "$B/timings?latitude=22.3&longitude=181&date=$D"
req "সব নেই"            "$B/timings"
req "date 31-02"        "$B/timings?latitude=22.3&longitude=91.7&date=31-02-2026"
req "date ভুল ফরম্যাট"  "$B/timings?latitude=22.3&longitude=91.7&date=2026-11-30"
req "date নেই"          "$B/timings?latitude=22.3&longitude=91.7"
req "school xyz"        "$B/timings?latitude=22.3&longitude=91.7&date=$D&school=xyz"
req "method 999"        "$B/timings?latitude=22.3&longitude=91.7&date=$D&method=999"
req "method 1.5"        "$B/timings?latitude=22.3&longitude=91.7&date=$D&method=1.5"
req "date লিপ নয় 29-02-2027" "$B/timings?latitude=22.3&longitude=91.7&date=29-02-2027"

# ---------- ৪. বৈধ প্রান্তিক মান ----------
h "৪. বৈধ প্রান্তিক মান"
exp "200 (শেষটি ছাড়া)। lat=0 lon=0 আগে 502 দিয়েছিল, এখন কী আসে দেখতে চাই"
req "লিপ ডে 29-02-2028"   "$B/timings?latitude=22.3569&longitude=91.7832&date=29-02-2028"
req "school বড় হাতে"      "$B/timings?$Q&date=$D&school=HANAFI"
req "অজানা param"          "$B/timings?$Q&date=$D&foo=bar"
req "method/school ছাড়া"  "$B/timings?latitude=22.3569&longitude=91.7832&date=$D"
req "বছরের শেষ 31-12-2026" "$B/timings/wajib?$Q&date=31-12-2026"
req "lat 0 lon 0"          "$B/timings?latitude=0&longitude=0&date=$D"

# ---------- ৫. মাযহাব তুলনা ----------
h "৫. মাযহাব তুলনা"
exp "শুধু asr.start ও dhuhr.end আলাদা। shafi: asr প্রায় 14:4x, hanafi: প্রায় 15:3x। fajr, maghrib, isha হুবহু এক"
req "hanafi" "$B/timings/wajib?$Q&date=$D&school=hanafi"
req "shafi"  "$B/timings/wajib?$Q&date=$D&school=shafi"

# ---------- ৬. getNextDay ----------
h "৬. getNextDay"
exp "01-03-2028 22-06-2026 01-01-2027 29-02-2028 01-03-2027"
cat > .tmp_nextday.ts <<'EOF'
import { getNextDay } from "./utils/date_utils.ts";
console.log(
  getNextDay("29-02-2028"),
  getNextDay("21-06-2026"),
  getNextDay("31-12-2026"),
  getNextDay("28-02-2028"),
  getNextDay("28-02-2027"),
);
EOF
run "getNextDay" "pnpm dlx tsx .tmp_nextday.ts 2>&1 | tail -5"
rm -f .tmp_nextday.ts

# ---------- ৭. isha.end যাচাই ----------
h "৭. isha.end = পরের দিনের Fajr - ১"
exp "isha.end ঠিক পরের দিনের Fajr এর এক মিনিট আগে"
req "আমাদের API (29-02-2028)" "$B/timings/wajib?latitude=22.3569&longitude=91.7832&date=29-02-2028&method=1"
run "Aladhan 01-03-2028 Fajr" "curl -s 'https://api.aladhan.com/v1/timings/01-03-2028?latitude=22.3569&longitude=91.7832&method=1' | grep -o '\"Fajr\":\"[^\"]*\"'"

# ---------- ৮. অক্ষাংশ সীমা ----------
h "৮. অক্ষাংশ সীমা (N=45 বসানো থাকলে)"
exp "44, 45, -45 → 200; 46, 60, -46 → 400 (সীমা এখনো না বসালে সবই 200, সেটি স্বাভাবিক)"
for lat in 44 45 46 60 -45 -46; do
  req "latitude=$lat" "$B/timings?latitude=$lat&longitude=10&date=21-06-2026&method=1"
done

# ---------- ৯. HTTP বিধি ----------
h "৯. HTTP বিধি"
exp "POST → 405; অজানা পথ → 404 (JSON হলে ভালো, HTML হলে জানাবেন)"
run "POST wajib" "curl -s -i -X POST '$B/timings/wajib' | head -12"
run "অজানা পথ" "curl -s -i '$B/xyz' | head -12"
run "এরর রেসপন্স হেডার" "curl -s -i '$B/timings/wajib?latitude=abc' | head -10"

# ---------- ১০. ক্যাশ ও গতি ----------
h "১০. ক্যাশ ও গতি"
exp "একই URL বারবার দ্রুত (০.০৫s এর নিচে), নতুন lat ধীর (প্রায় ১s)"
U="$B/timings?$Q&date=$D&school=hanafi"
run "একই URL ৩ বার" "for i in 1 2 3; do curl -s -o /dev/null -w \"run\$i: %{time_total}s\n\" '$U'; done"
run "নতুন latitude" "curl -s -o /dev/null -w 'নতুন: %{time_total}s\n' '$B/timings?latitude=23.81&longitude=90.41&date=$D&method=1&school=hanafi'"

# ---------- ১১. Aladhan সরাসরি (তুলনার জন্য) ----------
h "১১. Aladhan সরাসরি"
exp "school=0 এ Asr আগে, school=1 এ Asr প্রায় ৪৫ মিনিট পরে। lat=0 lon=0 এ কী আসে দেখতে চাই"
A="https://api.aladhan.com/v1/timings/$D"
run "school=0"  "curl -s '$A?latitude=22.3569&longitude=91.7832&method=1&school=0' | grep -o '\"Asr\":\"[^\"]*\"'"
run "school=1"  "curl -s '$A?latitude=22.3569&longitude=91.7832&method=1&school=1' | grep -o '\"Asr\":\"[^\"]*\"'"
run "lat 0 lon 0" "curl -s -i '$A?latitude=0&longitude=0&method=1' | head -15"

echo "সম্পন্ন: $OUT"