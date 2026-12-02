# Plan: base del repositorio, tests e2e y README

**Estado:** pendiente de aprobación. Paso 0 (check de Dependabot): corrección en `dev` hecha y subida; el comentario en el PR #23 está pendiente.
**Origen:** análisis `/analisis` del 2026-12-02 (solo lectura).
**Punto de partida verificado:** `pnpm run check` pasa en `dev`; `pnpm run test:e2e` da 26 pasados y 2 omitidos; tres repeticiones dan 78 pasados y 6 omitidos, sin tests inestables.

---

## 0. Paso previo: check de Dependabot (corrección en `dev` hecha; PR #23 pendiente)

- **Hallazgo:** el PR #23 (grupo `npm-major`, contra `dev`) sube `typescript` de 6.0.3 a 7.0.2. `typescript-eslint` 8.74 no soporta TypeScript 7, así que `pnpm run lint` falla en CI con «typescript-eslint does not support TS 7.0». El job `check` queda en rojo.
- **Causa:** Dependabot agrupa los saltos *major* y no sabe que `typescript-eslint` aún no los soporta.
- **Corrección:** regla `ignore` en `.github/dependabot.yml` para `typescript` con `version-update:semver-major`, con un comentario que explica el motivo. Se quita cuando `typescript-eslint` soporte TS 7.
- **Commit:** `ci(dependabot): ignore TypeScript 7 until typescript-eslint supports it`.
- **Verificación:** YAML válido (PyYAML), `pnpm run check` en `dev` sin errores con TypeScript 6.0.3.
- **PR #23:** el usuario lo fusionó en `dev` (`93f6268`) con el check todavía en rojo. Eso dejó TypeScript 7.0.2 en `dev` y el lint roto. Se corrige con `e1448ba` (`fix(deps): restore TypeScript 6 until typescript-eslint supports 7`), que fija `typescript` a `~6.0.3`. La regla `ignore` evita nuevas propuestas de TS 7, pero no revierte lo ya fusionado.
- **Comentario en PR #23:** no hace falta; el PR está cerrado. El comando `@dependabot ignore typescript major version` no se ha publicado.
- **Pendiente:** Dependabot puede leer la configuración de la rama por defecto (`main`) y no de `dev`. Hasta que `dev` llegue a `main`, puede seguir proponiendo TS 7. Comprobar tras el merge.

---

## 1. Estado actual (resumen)

**Repositorio y GitHub**
- Repo público. Rulesets `protect-main` (PR obligatorio, check `check` obligatorio y estricto) y `protect-dev` (sin borrado ni force push) activos.
- Solo merge commit; borrado automático de ramas desactivado.
- CI (`check` y `e2e`), Dependabot con grupos, alertas y security updates, secret scanning y push protection activos.
- `dev` va un merge commit por detrás de `main` (merge del PR #21).
- `AGENTS.md` dice «No test framework, no CI»: ya no es cierto.

**Tests e2e**
- Playwright 1.65.1 bien configurado: projects desktop y mobile, datos controlados, sin `waitForTimeout` ni `nth(`.
- Sin axe-core, sin tests de teclado, sin tests de consola.
- Sin cobertura del fallo al cargar el listado (discover 500), ni del id inexistente en el detalle, ni del proxy `api/tmdb.ts`.
- Layout móvil: solo comprueba scroll horizontal.

**README**
- Incompleto y desfasado: faltan índice, calidad y tests, datos, despliegue, contribuir y licencia.
- Dice Node 18+ (Vite exige `^20.19.0 || >=22.12.0`) y usa `npm run` con un proyecto pnpm.
- No menciona `TMDB_API_KEY`.
- Scripts: faltan 3 de 7.
- Arquitectura: menciona un «Global State» que no existe.
- Ejemplo de uso con API inexistente (`getMovies`).
- Estructura con carpetas que no existen (`public/`, `src/assets/`) y sin `api/`, `e2e/`, `src/pages/`, `docs/`, `.github/`.
- Enlace `#documentation` roto.

**Hallazgos de código (leídos, no cubiertos por tests)**
- `Home.tsx:59`: el título `h1` con `onClick` (reset) no es accesible por teclado.
- `MovieDetail.tsx:76-83`: `ShineBorderButton` envuelve un `<button>` (botón anidado, documentado en el propio test).
- `GenreFilters.tsx:18`: el `.map` no tiene `key`.
- `Home.tsx:54`: `max-w-[50%]` en todos los anchos. Posible contenido estrecho en móvil, no verificado visualmente.

---

## 2. Pasos

### Paso 1. Base del repositorio

- **Qué:** sincronizar `dev` con `main` para que el merge del PR #21 llegue a `dev`.
- **Por qué:** sin esto, el siguiente PR arrastraría diferencias de merge. No hay contenido nuevo que llevar a PR.
- **Ficheros:** ninguno; solo el merge commit.
- **Commit previsto:** el merge que genera git (`Merge remote-tracking branch 'origin/main' into dev`).
- **Verificación:**
  ```bash
  git fetch origin && git merge origin/main
  git log --oneline origin/main..dev   # vacío
  git diff --stat origin/main...dev    # vacío
  pnpm run check
  ```
- **Riesgo:** ninguno. Sin diff, no hace falta PR.
- **Opcional (decisión 4):** CodeQL, activado por el usuario desde la web.

### Paso 2. Tests e2e

**2A. Tests nuevos, sin tocar `src/`**

- **Qué y por qué:** cubrir lo que falta según la guía: accesibilidad automatizada, teclado, fallos de red y ids inexistentes.
  - `@axe-core/playwright` como devDependency. Confirmar la versión con `pnpm view @axe-core/playwright version` antes de instalar.
  - `e2e/accessibility.spec.ts`: axe en home, detalle y 404, con `expect(results.violations).toEqual([])`.
  - `e2e/keyboard-navigation.spec.ts`: el buscador tiene nombre accesible y se alcanza con Tab; Enter envía; los botones de género se activan con Enter; el foco es visible.
  - `e2e/home-discovery.spec.ts`: el fallo del listado (500) muestra el mensaje de error.
  - `e2e/movie-detail.spec.ts`: `/movie/999` muestra `role="alert"`.
  - `e2e/mobile-layout.spec.ts`: sustituir `isMobile` por `testInfo.project.name` en el `test.skip`.
- **Ficheros:** `package.json`, `pnpm-lock.yaml`, `e2e/accessibility.spec.ts`, `e2e/keyboard-navigation.spec.ts`, `e2e/home-discovery.spec.ts`, `e2e/movie-detail.spec.ts`, `e2e/mobile-layout.spec.ts`.
- **Commits previstos:**
  1. `chore(test): add axe-core for accessibility checks`
  2. `test(a11y): check home, detail and not-found pages with axe`
  3. `test(keyboard): cover search, genre buttons and visible focus`
  4. `test(errors): cover failed discovery and unknown movie ids`
  5. `test(layout): select the mobile project by name`
- **Verificación, tras cada commit:**
  ```bash
  pnpm run check
  pnpm run test:e2e
  pnpm exec playwright test --repeat-each=3   # para los tests nuevos
  ```
- **Riesgo:** axe probablemente encuentre problemas reales (botón anidado, `h1` con `onClick`, quizá contraste). Un test en rojo no se desactiva en silencio: se corrige en 2B o pasa a `test.fixme` con motivo escrito.

**2B. Correcciones en `src/` (solo las aprobadas, tras ver los resultados de 2A)**

- `GenreFilters.tsx`: `key` en el `.map`. Sin cambio visual.
- `Home.tsx`: el reset del título como `button` con las mismas clases. Mismo aspecto, accesible por teclado.
- `MovieDetail.tsx`: quitar el `<button>` anidado para que quede un único control interactivo.
- `Home.tsx`: `max-w-[50%]` **fuera** del plan hasta que se decida si es un fallo de diseño.
- **Commits previstos:** `fix(ui): add key to genre buttons`, `fix(ui): make the title reset keyboard accessible`, `fix(detail): remove the nested button in the back control`.
- **Verificación:** `pnpm run check` y `pnpm run test:e2e`.

### Paso 3. README (y `AGENTS.md`, si se aprueba)

- **Qué:** reescribir `README.md` en inglés con el orden de la guía: cabecera, índice, descripción, funcionalidades, arquitectura, puesta en marcha, scripts, calidad y tests, datos y fuentes, despliegue, estructura, documentación, contribuir y licencia.
  - Puesta en marcha: Node `^20.19.0 || >=22.12.0`, pnpm, `.env` con `TMDB_API_KEY` (referencia a `.env.example`) y `pnpm dev`.
  - Scripts: los 7 de `package.json`, con `pnpm`.
  - Arquitectura: diagrama corregido, con el proxy `/api/tmdb` y sin «Global State».
  - Estructura: árbol real.
  - Se quita el ejemplo de uso obsoleto.
  - Se quita el enlace `#documentation`, o se crea la sección `Documentation`.
- **Ficheros:** `README.md`. Si se aprueba la decisión 3, también `AGENTS.md` (sección Stack).
- **Commits previstos:** `docs(readme): rewrite README in English with setup, scripts and tests`; si procede, `docs(agents): update stack notes for e2e tests and CI`.
- **Verificación:**
  ```bash
  pnpm run lint
  pnpm run build
  pnpm run test:e2e
  ```
  Además: cada comando y ruta del README contra `package.json` y el árbol real; `grep` para comprobar que no quedan `npm run` ni `getMovies`.
- **Riesgo:** depende de las decisiones 2 y 3.

---

## 3. Acciones del usuario

- Fusionar el PR `dev` → `main` con merge commit cuando esté listo.
- Revisar el PR #23 y confirmar que Dependabot lo cierra o lo rehace sin TypeScript 7. Tras el merge a `main`, comprobar que la regla `ignore` se aplica.
- Confirmar en Vercel que `TMDB_API_KEY` está en Production y Preview. No es comprobable desde el repo.
- Opcional: activar CodeQL en Settings → Code security → Code scanning → Default setup.
- Opcional: en el ruleset `protect-main`, dejar solo merge commit como método permitido, para que coincida con la configuración del repo.

## 4. Decisiones abiertas

1. **Correcciones en `src/` (paso 2B):** ¿se aprueban `key`, reset del título accesible y botón anidado? Recomendación: sí, son cambios sin efecto visual. `max-w-[50%]` queda fuera.
2. **`docs/plan-e2e-y-dependabot.md`:** plan ya ejecutado. ¿Se elimina? Recomendación: sí.
3. **`AGENTS.md`:** ¿se actualiza su sección Stack en el paso 3? Recomendación: sí.
4. **CodeQL:** ¿se activa? Opcional, gratuito en repo público.
5. **Test `@integration`:** Recomendación: no añadirlo. `vite preview` no sirve `/api/tmdb`, así que haría falta otro servidor en CI. Se mantiene fuera, como en el plan anterior.
6. **Test del proxy `api/tmdb.ts`:** fuera de alcance. Requeriría un framework unitario (Vitest), que hoy no existe.

## 5. Riesgos

| Riesgo | Mitigación |
|---|---|
| axe o el teclado encuentran fallos reales en 2A | Se corrigen en 2B con aprobación, o pasan a `test.fixme` con motivo |
| Dependabot vuelve a proponer TypeScript 7 antes de que `dev` llegue a `main` | Comentario en PR #23 y revisión tras el merge |
| Un salto de Dependabot rompe lint de nuevo | El grupo `npm-major` se revisa a mano antes de fusionar |
| Diferencia de versión de pnpm entre local y CI | Ambos usan 12.6.0 |
