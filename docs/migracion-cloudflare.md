# Migración de Vercel a Cloudflare Workers

Guía paso a paso para pasar el sitio a Cloudflare sin quedarse sin página. Vercel sigue publicando hasta el último paso.

## 0. Antes de empezar

1. **Copia tus claves de Vercel.** Vercel → proyecto → **Settings → Environment Variables**. Anota en un lugar privado el valor de cada una:
   - `DATABASE_URL`
   - `ADMIN_PASSWORD` y, si existe, `ADMIN_SESSION_SECRET`
   - Todas las que empiezan con `PUBLIC_` (WhatsApp, correo, redes, mapas, PayPal…)
2. **La base de datos se queda donde está.** Es Neon y Cloudflare se conecta a ella con la misma `DATABASE_URL`. Como se creó desde Vercel (Storage), **no borres el proyecto de Vercel ni su base de datos** hasta completar el paso 6.

## 1. Conectar el repositorio

1. Entra a [dash.cloudflare.com](https://dash.cloudflare.com) (crea la cuenta si no tienes).
2. **Workers & Pages → Create → Import a repository** → conecta GitHub y elige `Monta-as-del-Tenorio`.
3. Nombre del proyecto: `montanasdeltenoriopage` (el mismo de `cloudflare.config.ts`). Rama de producción: `main`.
4. Cloudflare detecta que el proyecto usa `cf` y propone los comandos. Revisa que queden así:
   - **Build command:** `npm run build` (no `npx cf build`: el nuestro también genera imágenes y encabezados).
   - **Deploy command:** `npx cf deploy --prebuilt`
   - **Preview command** (otras ramas): `npx cf previews deploy` (sin `--prebuilt`: `cf` compila en modo de prueba)
5. Activa **Builds for non-production branches**, para que cada PR tenga su versión de prueba.

## 2. Variables para compilar

Worker → **Settings → Build → Variables and secrets**. Se usan al armar las páginas:

| Variable | Valor |
|---|---|
| `NODE_VERSION` | `22` |
| `PUBLIC_SITE_URL` | Por ahora la dirección `https://montanasdeltenoriopage.<tu-cuenta>.workers.dev`. Cuando tengas dominio, cámbiala. |
| Todas las `PUBLIC_*` | El mismo valor que en Vercel |
| `DATABASE_URL` | El mismo valor que en Vercel. Con ella las tarjetas muestran los precios guardados en el panel. |

## 3. Claves secretas del sitio

Worker → **Settings → Variables and Secrets → Add**, tipo **Secret**. Se usan cuando el sitio responde (reservas, panel, formularios):

`DATABASE_URL`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `TELEGRAM_RESERVAS_BOT_TOKEN`, `TELEGRAM_CHAT_RESERVAS_ID`

Si `ADMIN_SESSION_SECRET` no existía en Vercel, crea una cadena aleatoria larga. Las dos de Telegram se obtienen como explica el README ("Avisos por Telegram").

## 4. Publicar al guardar precios

Worker → **Settings → Builds → Deploy Hooks → Create** → rama `main` → copia la URL y guárdala como secreto `DEPLOY_HOOK_URL` (paso 3).

## 5. Probar

1. En GitHub, en el PR de la migración, Cloudflare deja un enlace a la versión de prueba. Revisa portada, calendario, carrito, formulario de contacto y `/admin/`.
2. Si todo está bien, fusiona el PR. Cloudflare publica `main` en `https://montanasdeltenoriopage.<tu-cuenta>.workers.dev`.
3. Vercel ya no publica los cambios nuevos: `vercel.json` lo apaga, porque compilaría este código sin error pero con todas las páginas en 404. Sigue mostrando la última versión buena.
4. En el sitio de Cloudflare: entra a `/admin/`, guarda los precios una vez y confirma que en 1 o 2 minutos se vuelve a publicar.

## 6. Apagar Vercel

Solo cuando Cloudflare funcione completo:

1. **Base de datos:** en Neon, confirma que la base quedó en tu propia cuenta de Neon y no depende de Vercel. Si aparece como administrada por Vercel, usa la opción de Neon para transferirla a tu cuenta antes de seguir.
2. Vercel → proyecto → **Settings → Git → Disconnect**, para que deje de intentar compilar.
3. Cuando la base esté a salvo y ya no necesites el sitio viejo, puedes borrar el proyecto de Vercel.

## 7. Dominio (cuando lo tengas)

Worker → **Settings → Domains & Routes → Add → Custom domain**. El dominio tiene que estar en tu cuenta de Cloudflare: Cloudflare indica qué servidores de nombres poner donde lo compraste. Luego cambia `PUBLIC_SITE_URL` al dominio y vuelve a publicar.
