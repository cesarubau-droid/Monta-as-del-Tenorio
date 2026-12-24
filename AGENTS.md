# Montañas del Tenorio — sitio web

Negocio familiar de turismo en Río Celeste, Costa Rica: 3 cabañas (Tenorio, Colibrí, Tapir) y 3 tours (tubing, chocolate, caminata nocturna). El sitio es bilingüe (EN en `/`, ES en `/es`) y está orientado a reservas.

Stack: Astro 7, CSS propio, TypeScript, Cloudflare Workers (`main` = producción), Neon Postgres y avisos por Telegram. Sin librerías de UI.

## Reglas de trabajo (estrictas)

- No crees, edites ni borres archivos, ramas, commits, PRs ni issues sin aprobación explícita de Nee. Propón los cambios como diff o fragmentos de código para que él los aplique.
- Por defecto trabaja en modo revisión: lee, analiza y reporta. No ejecutes comandos que modifiquen el repo ni el remoto (`git commit`, `git push`, `git reset`, etc.).
- Zonas protegidas: no las modifiques aunque parezca útil. Solo si Nee lo pide de forma explícita.
  - Panel de administración: `src/pages/admin/**`, `src/layouts/Admin.astro`, `src/lib/admin-auth.ts`
  - Base de datos: `src/lib/db.ts`
  - Variables de entorno: `.env*`. Nunca leas ni muestres sus valores.
- El carrito (`/api/cart`) y el panel `/admin` están en pruebas, no en producción.

## Comandos

Node 22.12 o superior y npm 10 o superior. En Windows PowerShell usa `npm.cmd` (`npm.ps1` está bloqueado).

- `npm install`
- `npm run dev` → http://localhost:4321
- `npm run build` → genera imágenes provisionales, compila y agrega cabeceras de seguridad

No hay pruebas ni linter. La verificación mínima de cualquier cambio es que `npm run build` termine sin errores.

## Estructura

- `src/pages/[...path].astro`: router único de todas las páginas EN y ES
- `src/pages/api/`: `inquiry`, `cart`, `booking`
- `src/views/` y `src/components/`: páginas y piezas de interfaz
- `src/data/`: `offer.ts` (cabañas, tours, precios), `content.ts`, `legal.ts`, `media.ts` (único registro de fotos)
- `src/i18n/`: `routes.ts` (URLs) y `ui.ts` (textos EN/ES)
- `src/lib/`: reservas, precios, validación
- `src/scripts/`: JavaScript del navegador
- `README.md` documenta el flujo de reservas, Cloudflare y los avisos por Telegram

## Convenciones

- Todo texto visible va en los dos idiomas (`src/i18n/ui.ts` o `src/data/*`).
- Las fotos se cambian solo en `src/data/media.ts`.
- El servidor recalcula precios y disponibilidad. Nunca confíes en precios que vengan del navegador.
- CSS propio con las variables de `src/styles/global.css`. No agregues librerías ni dependencias en el navegador.
- La CSP del sitio usa hashes (`astro.config.mjs`). No agregues scripts externos ni inline sin avisar a Nee.
- Accesibilidad WCAG AA: foco visible, teclado completo y respeto a `prefers-reduced-motion`.
- Todas las URLs terminan en `/`.
- Diseño editorial tipo revista de viajes (paleta oficial: crema `#FFF7F1`, oliva `#5A5B26` y dorado `#B68423`, más el carbón `#33322B` para textos, el verde `#5C8A3A` para una palabra en cursiva en títulos grandes y el lima `#BFE35A` rebajado para fondos suaves; sin otros colores salvo el rojo de los errores de formulario, sin modo oscuro y sin recolorear el logo). No copiar colores, textos ni marca de otros sitios.
- No uses fotos con huéspedes identificables sin permiso.
- Código limpio y mínimo. Sin comentarios decorativos ni explicaciones de más.

## Git

- Ramas `tipo/descripcion` (`feat/`, `refactor/`, `fix/`) y PR a `main`.
- Commits en español: `feat: ...`, `refactor: ...`, `fix: ...`.

## Cuando te pidan una revisión

Reporta los hallazgos ordenados por gravedad, con archivo y línea. Distingue lo que verificaste de lo que sospechas. No apliques correcciones.