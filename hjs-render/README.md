
# HansJok Store — Render Ready

## Jalankan lokal
```
npm install
cp .env.example .env
npm start
```

## Deploy ke Render (Blueprint)
1. Push ke GitHub (repo berisi file `render.yaml`).
2. Render → New → Blueprint → pilih repo → Apply.
3. Setelah service dibuat, buka tab **Environment** dan isi:
   - MERCHANT_ID
   - SECRET
4. Tunggu deploy selesai → situs online.
