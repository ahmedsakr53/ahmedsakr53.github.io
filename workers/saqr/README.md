# صقر (Saqr) — AI chat worker

Backend للشات بتاع «صقر» في تطبيق أحمد. Cloudflare Worker مجاني بيكلم Gemini API.
**مفتاح Gemini بيعيش في أسرار الـ Worker بس — ممنوع يتحط في الريبو أو الصفحة.**

## النشر (دقائق، مرة واحدة)

1. اعمل حساب Cloudflare مجاني: https://dash.cloudflare.com/sign-up
2. ثبّت wrangler: `npm install -g wrangler` ثم `wrangler login`
3. من المجلد ده:
   ```bash
   wrangler secret put GEMINI_API_KEY   # الصق مفتاح Gemini لما يطلبه
   wrangler deploy
   ```
4. هيطلعلك رابط زي `https://saqr-ahmed.<account>.workers.dev`
   — حدّث ثابت `SAQR_WORKER_URL` في `app.js` على `<الرابط>/chat`.

## مفتاح Gemini المجاني

من Google AI Studio: https://aistudio.google.com/apikey — «Create API key».
الخطة المجانية بتشيل استخدام موقع شخصي براحة.

## الأمان

- CORS مقفول على دومين الموقع.
- Rate limit لكل IP (20 رسالة / 10 دقائق).
- الرسائل بتتقص لطول معقول، وآخر 12 رسالة بس بتتبعت للنموذج.
- الـ system prompt فيه قاعدة خصوصية صارمة: صقر مايتكلمش غير عن اللي منشور على الموقع.

## قايمة النشر (لازم تتنفذ كل مرة)
1. `./predeploy.sh` قبل `npx wrangler deploy`: بيتأكد إن ربط KV (`SAQR_CHATS`) موجود في wrangler.toml. من غيره الأدمن و/live والشات بيقعوا (Error 1101).
2. `npx wrangler deploy`
3. `./smoke.sh` بعد النشر: بيفحص admin و/live و/chat/status ورد شات. لو أي فحص فشل: `npx wrangler rollback` للرجوع لآخر إصدار شغال، وبعدها صلّح.
4. اختبر الميزة اللي اتغيّرت بنفسك.
