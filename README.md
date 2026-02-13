# Business Spike - Static Web Version

تم تحويل التطبيق إلى نسخة ويب ثابتة (`HTML/CSS/JS`) تعمل مباشرة على GitHub Pages بدون Node.js أو build.

## الملفات الأساسية

- `index.html`
- `styles.css`
- `engine.js`
- `app.js`

## التشغيل المحلي

يمكن تشغيله محليًا بأي Static Server بسيط، مثال:

```bash
cd business-spike-feasibility-sim
python3 -m http.server 5500
```

ثم افتح:

- [http://localhost:5500](http://localhost:5500)

## النشر على GitHub Pages

1. ارفع الملفات إلى Repository على GitHub.
2. ادخل على `Settings` ثم `Pages`.
3. في `Build and deployment` اختر:
   - `Source`: `Deploy from a branch`
   - `Branch`: `main` (أو `master`)
   - `Folder`: `/ (root)`
4. احفظ الإعدادات، وانتظر 1-3 دقائق حتى يتم النشر.
5. افتح رابط GitHub Pages الذي سيظهر في نفس الصفحة.

