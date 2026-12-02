# Plan: tests e2e, job de CI separado y Dependabot agrupado

**Estado:** ejecutado. Pasos 1–7 en `dev` (PR #19 y #20 fusionados) y verificados con `pnpm run check` y `pnpm run test:e2e` (26 pasados, 2 omitidos: el test de layout móvil solo corre en el project `mobile`). Este documento se incluye en el PR `dev → main`.

**Origen:** plan 2 de `/analisis`, aprobado parcialmente por el usuario: `aria-label` en el buscador, corrección del detalle sin error, job de CI separado, Playwright como dependencia de desarrollo con tests, sin test de integración real, Dependabot agrupado y actualización de dependencias probada en un entorno temporal antes de subirla.

---

## 1. Alcance

Incluido:

- Cambios mínimos en `src/` para que los tests usen localizadores accesibles y para que el detalle muestre un error.
- Playwright como `devDependency` con dos projects (`desktop` y `mobile`).
- Tests e2e con datos controlados (`page.route`). Sin llamadas reales a TMDB.
- Job `e2e` separado en `ci.yml`, no obligatorio.
- Agrupación de PR de Dependabot.
- Prueba de actualización de dependencias en un clon temporal. Si todo pasa, se sube a `dev`.

Excluido:

- Test de integración real contra TMDB (`@integration`). No se hace.
- Test del proxy `api/tmdb.ts`. `vite preview` no sirve `/api/tmdb`; queda fuera de esta ronda.
- Cambios de maquetación en `Home.tsx` sin aprobación previa (ver sección 6, decisión 3).
- Cambios en rulesets o protecciones de GitHub. Los hace el usuario si hace falta.

## 2. Hallazgos que motivan el plan

| Hallazgo | Dónde | Por qué importa |
|---|---|---|
| El `<input>` del buscador no tiene nombre accesible | `src/components/SearchBar.tsx` | Sin nombre, `getByRole('textbox', { name })` no lo encuentra. |
| Si falla la carga del detalle, se muestra `Loading` para siempre | `src/pages/MovieDetail.tsx` | `useMoviesDetails` ya devuelve `error`, pero la página no lo usa. |
| `vite preview` no sirve `/api/tmdb` | `vite.config.ts` (middleware solo en `configureServer`) | Los tests deben interceptar las llamadas con `page.route`. |
| `tsconfig.node.json` solo incluye `vite.config.ts` y `api/` | `tsconfig.node.json` | Los specs de `e2e/` no se comprobarían con `tsc -b`. |
| Dependabot abre un PR por dependencia | `.github/dependabot.yml` | Hay 5 PR abiertos contra `dev` (#14–#18), uno por dependencia. |
| Hay saltos de versión mayor abiertos | PR #14–#18 | ESLint 9→10, TypeScript 5.9→6.0, `@types/node` 24→26, `globals` 16→17, `eslint-plugin-react-refresh` 0.4→0.5. Cada PR tiene CI en verde por separado, pero nadie ha probado el conjunto. |

## 3. Pasos

Orden fijo. Cada paso termina con su verificación. Si una verificación falla, se para y se reporta la salida real.

### Paso 1. Buscador con nombre accesible

- **Qué:** añadir `aria-label="Search movies"` al `<input>` de `SearchBar.tsx`.
- **Ficheros:** `src/components/SearchBar.tsx`.
- **Commit:** `fix(search): give the search input an accessible name`.
- **Verificación:**
  ```bash
  pnpm run lint
  pnpm run build
  ```

### Paso 2. Detalle que muestra el error

- **Qué:** en `MovieDetail.tsx`, leer `error` de `useMoviesDetails`. Si hay error, mostrar un bloque con `role="alert"` que reutilice el texto del hook (`"Error al cargar la película"`) y un enlace a `/`. Mientras no haya `movie` ni `error`, seguir mostrando `<Loading />`.
- **Ficheros:** `src/pages/MovieDetail.tsx`.
- **Commit:** `fix(detail): show an error when the movie cannot be loaded`.
- **Verificación:**
  ```bash
  pnpm run lint
  pnpm run build
  ```
  El test de este comportamiento se escribe en el paso 4. Antes del commit de corrección, debe verse en rojo en el clon temporal (paso 7).

### Paso 3. Playwright como dependencia de desarrollo

- **Qué:**
  - `pnpm add -D @playwright/test@1.65.1` (versión fijada, según la skill; se confirma con `pnpm view @playwright/test version` antes de instalar).
  - `pnpm exec playwright install chromium` en local.
  - `playwright.config.ts` nuevo: projects `desktop` (Desktop Chrome) y `mobile` (Pixel 7), `testDir: './e2e'`, `webServer` con `pnpm run build && pnpm run preview --port 4173 --strictPort`, `trace: 'on-first-retry'`, reporter `html` + `list`.
  - `package.json`: scripts `test:e2e` (`playwright test`) y `test:e2e:ui` (`playwright test --ui`).
  - `.gitignore`: añadir `playwright-report/` y `test-results/`.
  - `tsconfig.node.json`: añadir `"e2e"` a `include`, para que `tsc -b` compruebe los specs.
- **Ficheros:** `package.json`, `pnpm-lock.yaml`, `playwright.config.ts`, `.gitignore`, `tsconfig.node.json`.
- **Commit:** `chore(test): add Playwright as a dev dependency`.
- **Verificación:**
  ```bash
  pnpm run lint
  pnpm run build
  ```
  `test:e2e` no se verifica aquí porque todavía no hay specs (Playwright sale con error si no encuentra tests). Se verifica desde el paso 4.

### Paso 4. Tests e2e

Datos controlados en `e2e/fixtures/tmdb.ts`: funciones que interceptan `**/api/tmdb**` y devuelven películas ficticias en el formato de TMDB. No se usa ningún dato real.

Specs, un fichero por flujo, nombres en kebab-case:

| Fichero | Comportamiento que cubre |
|---|---|
| `e2e/home-discovery.spec.ts` | Carga de populares; scroll infinito pide la página 2. |
| `e2e/search.spec.ts` | Búsqueda por el input (`getByRole('textbox', { name: 'Search movies' })`); mensaje de "no encontrado" con resultados vacíos; mensaje de error con HTTP 500. |
| `e2e/genre-filter.spec.ts` | Filtrar por género envía `with_genres`; pulsar el título restablece filtros. |
| `e2e/sort-selector.spec.ts` | Cambiar el orden envía `sort_by`. |
| `e2e/movie-detail.spec.ts` | Navegar desde una tarjeta al detalle; botón "Back to Home"; duración formateada; estado de error (HTTP 500 en `movie/*` muestra `role="alert"`). |
| `e2e/not-found.spec.ts` | Una ruta desconocida muestra "404 Not Found". |
| `e2e/mobile-layout.spec.ts` | En el project `mobile`, sin scroll horizontal (`scrollWidth > innerWidth` es falso). |

Reglas: localizadores semánticos, aserciones web-first, sin `waitForTimeout`, sin `nth()`, tests independientes, nombres de test en inglés. Ningún test con `@integration`.

- **Commits:**
  1. `test(home): cover discovery, infinite scroll and search`
  2. `test(filters): cover genre filter and sort selector`
  3. `test(detail): cover movie detail, error state and unknown routes`
  4. `test(layout): check the mobile layout has no horizontal scroll`
- **Ficheros:** `e2e/fixtures/tmdb.ts` y los specs de la tabla.
- **Verificación:**
  ```bash
  pnpm run lint
  pnpm run build
  pnpm run test:e2e
  ```
  Se comprueba que el test del estado de error del detalle falla antes del paso 2 (en el clon temporal) y pasa después.

### Paso 5. Job `e2e` separado en CI

- **Qué:** añadir un job `e2e` en `.github/workflows/ci.yml`, independiente del job `check`. Mismos pasos de preparación (pnpm 12.6.0, Node 22, caché de pnpm, `pnpm install --frozen-lockfile`), más:
  ```yaml
  - run: pnpm exec playwright install --with-deps chromium
  - run: pnpm run test:e2e
  - uses: actions/upload-artifact@<versión mayor vigente>
    if: failure()
    with:
      name: playwright-report
      path: playwright-report/
  ```
  El job **no** se añade a los checks obligatorios del ruleset. El único obligatorio sigue siendo `check`.
- **Ficheros:** `.github/workflows/ci.yml`.
- **Commit:** `ci: run Playwright tests in a separate job`.
- **Verificación:** YAML válido. El job solo se ejecuta en un PR, así que se comprueba con `gh pr checks` cuando exista el PR (paso 8). Las versiones de las acciones se confirman antes de escribirlas, porque no están verificadas en esta sesión.

### Paso 6. Dependabot agrupado

- **Qué:** añadir `groups` a `.github/dependabot.yml`, para que las actualizaciones lleguen en un PR por grupo en lugar de un PR por dependencia. Propuesta (ver decisión 1):
  ```yaml
  version: 2
  updates:
    - package-ecosystem: npm
      directory: /
      target-branch: dev
      schedule:
        interval: weekly
      open-pull-requests-limit: 5
      groups:
        npm-minor-and-patch:
          patterns: ["*"]
          update-types: ["minor", "patch"]
        npm-major:
          patterns: ["*"]
          update-types: ["major"]
    - package-ecosystem: github-actions
      directory: /
      target-branch: dev
      schedule:
        interval: weekly
      groups:
        github-actions:
          patterns: ["*"]
  ```
- **Ficheros:** `.github/dependabot.yml`.
- **Commit:** `ci(dependabot): group updates into one pull request per group`.
- **Verificación:** YAML válido y contrastado con la documentación de Dependabot. Los grupos solo se aplican a los PR nuevos. Los 5 PR abiertos no se reagrupan solos (ver paso 8 y decisión 2).

### Paso 7. Prueba de actualización en un entorno temporal

**Objetivo:** comprobar que las actualizaciones de los PR #14–#18, aplicadas **juntas**, no rompen lint, build ni e2e. CI ha pasado por separado, pero el conjunto no se ha probado.

**Requisito:** los pasos 1–6 están commiteados en `dev` local, sin subir.

1. **Clon temporal** en el scratchpad, sin remoto, para que no pueda hacer push:
   ```bash
   git clone --branch dev "D:/FuckEstudios/Idiomas/Webs/CineMaster" "<scratchpad>/deps-test"
   cd "<scratchpad>/deps-test" && git remote remove origin
   ```
2. **Línea base** (antes de actualizar), para atribuir cualquier fallo:
   ```bash
   pnpm install --frozen-lockfile
   pnpm run check
   pnpm exec playwright install chromium
   pnpm run test:e2e
   ```
   Si la línea base falla, se para: el problema no es de las actualizaciones.
3. **Aplicar las actualizaciones** de los PR abiertos, con las versiones exactas de cada PR:
   ```bash
   pnpm add -D typescript@6.0.3 @types/node@26.6.6 globals@17.14.0 eslint@10.15.0 eslint-plugin-react-refresh@0.5.8
   ```
4. **Repetir** la verificación completa:
   ```bash
   pnpm run check
   pnpm run test:e2e
   ```
5. **Criterio de éxito:** lint sin errores nuevos, build sin errores, e2e en verde en los dos projects.

**Si algo falla:** no se corrige en silencio. Se reporta la salida real y se decide con el usuario: corregir el código, o dejar esa dependencia fuera del grupo.

**Si todo pasa:**

1. En el repo real (`dev`), aplicar el mismo `pnpm add -D ...` y commitear:
   `chore(deps): update development dependencies`.
2. Verificar de nuevo en el repo real: `pnpm run check` y `pnpm run test:e2e`.
3. Subir `dev`: `git push origin dev`. Es el paso que el usuario describe como "subirlas".

Al terminar, borrar el clon temporal del scratchpad.

### Paso 8. Subida y PR

- Subir `dev` (si el paso 7 ha pasado).
- Abrir PR `dev → main` (ver decisión 5 sobre si la CI y Dependabot van en PR aparte). Se revisan los checks con `gh pr checks --watch`.
- Entregar la URL y parar. El merge lo hace el usuario.
- Cerrar los 5 PR antiguos de Dependabot (#14–#18) **solo con confirmación**. Dependabot suele cerrar los PR que quedan superados, pero si no lo hace, se cierran a mano.

## 4. Criterios de aceptación

- `pnpm run check` pasa en el estado final.
- `pnpm run test:e2e` pasa en `desktop` y `mobile`, sin tests saltados salvo `test.fixme` aprobados.
- El job `e2e` aparece en el PR y está en verde.
- `dependabot.yml` agrupa las actualizaciones.
- Ningún test llama a TMDB real. No hay `@integration`.
- `dist/`, `playwright-report/` y `test-results/` no se commitean.

## 5. Riesgos

| Riesgo | Mitigación |
|---|---|
| El test de layout móvil falla por `max-w-[50%]` en `Home.tsx`. | Se para y se pregunta (decisión 3). No se toca la maquetación sin aprobación. |
| ESLint 10 o `eslint-plugin-react-refresh` 0.5 rompen la configuración de lint. | Se detecta en el paso 7. Si pasa, se reporta. |
| TypeScript 6 cambia algo del build. | Se detecta en el paso 7 con `pnpm run build`. |
| `pnpm install --frozen-lockfile` falla por diferencia de versión de pnpm entre local y CI. | Se comprueba `pnpm -v` en el paso 7 y se compara con `12.6.0` del workflow. |
| Playwright necesita navegadores y dependencias del sistema en CI. | `playwright install --with-deps chromium` en el job `e2e`. |
| `pnpm run lint` recorre `e2e/` y `playwright.config.ts` con las reglas de React. | Se revisa en el paso 4. |
| Los tests dependen de la hora o de datos reales. | Datos ficticios fijos en `fixtures/tmdb.ts`. |

## 6. Decisiones pendientes del usuario

1. **Dependabot, grupos:** ¿dos grupos npm (minor+patch y major aparte) o uno solo? **Recomendación:** dos. Así los saltos mayores no se mezclan con parches.
2. **PR antiguos de Dependabot (#14–#18):** ¿se cierran cuando la actualización esté en `dev`? **Recomendación:** sí, tras confirmar.
3. **Layout móvil:** si el test falla, ¿se corrige `Home.tsx` o se deja como `test.fixme`? **Recomendación:** dejarlo como `test.fixme` y abrir una tarea aparte.
4. **Job e2e:** ¿no obligatorio (como en este plan) o obligatorio en el ruleset? **Recomendación:** no obligatorio, para no bloquear PR por un test nuevo.
5. **Estructura de PR:** ¿un único PR `dev → main` con todo, o CI y Dependabot en un PR aparte? La skill `git-commit-push` (0.3) pide que los cambios de CI y bots vayan en su propio PR. **Recomendación:** PR aparte para CI y Dependabot (pasos 5 y 6), y el resto en otro.
6. **Bug del placeholder del buscador:** `SearchBar.tsx` usa `placeholder={text}`, que repite lo escrito. No está en el plan aprobado. ¿Se corrige en el mismo commit del paso 1? **Recomendación:** sí, es una línea, pero necesito tu aprobación.
7. **Idioma del error del detalle:** el texto del hook está en español (`"Error al cargar la película"`), igual que los mensajes de `Home`, mientras que el resto de la UI está en inglés. **Recomendación:** reutilizar el texto del hook, para ser coherente con `Home`. La inconsistencia de idioma queda como tarea aparte.

## 7. Acciones del usuario

- Revisar y responder a las decisiones 1–7.
- Confirmar el cierre de los PR antiguos de Dependabot (decisión 2).
- Fusionar los PR (merge commit), según la estructura elegida en la decisión 5.
- Tras el primer run de Dependabot con la nueva configuración, comprobar que los PR llegan agrupados.
