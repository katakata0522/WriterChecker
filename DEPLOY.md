# Writer Checker Deploy Guard

Web版の編集先は、このリポジトリの `master` ブランチです。Chrome拡張のストア提出は拡張側の手順で行います。

## Commands

- Local preview

```powershell
npm run dev
```

- Production health check:

```powershell
npm run verify:prod
```

- Deploy to Xserver with permission normalization + health check:

```powershell
npm run deploy:xserver
```

## What this prevents

- `js/*.js` returning `403`
- Missing `robots.txt` / `sitemap.xml`
- Broken asset references in `index.html`, including the V3 stylesheet

## Optional custom base URL

```powershell
npm run verify:prod -- https://katakatalab.com/writer-checker/
```
