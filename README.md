# 🎄 Invitación de Navidad – Familia Paredes Torrez

## Correr en tu PC
```
npm run dev
```
Abre http://localhost:3000 (las confirmaciones se guardan en `data/rsvp.json`).

## Subir a Vercel
1. Sube el repo a GitHub e impórtalo en vercel.com (sin framework, sin build).
2. En el proyecto: **Storage → Marketplace → Upstash Redis → Create** y conéctalo al proyecto
   (agrega solas las variables `KV_REST_API_URL` / `KV_REST_API_TOKEN`).
3. **Deployments → Redeploy**. Listo: la lista de invitados es compartida entre todos.

## Qué editar
- `public/app.js` → bloque `CONFIG` (cantidad de invitados, fecha, ideas de golosinas).
- `public/index.html` → textos, horarios del programa y pasos del juego.
