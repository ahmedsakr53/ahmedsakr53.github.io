#!/bin/sh
# خطوة البناء: بتولّد النسخ المصغّرة اللي الموقع بيحمّلها، وبتختم رقم النسخة على كل ملف.
# الملفات الأصلية app.js و style.css بتفضل زي ما هي في الريبو (source of truth).
# الاستخدام: sh build.sh
set -e
node build-stamp.js
npx --yes terser@5 app.js -c -m --comments false -o app.min.js
npx --yes csso-cli@4 style.css -o style.min.css
echo "OK: app.min.js + style.min.css + stamped refs"
