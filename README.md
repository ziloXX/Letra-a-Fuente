# Letra a Fuente

[![Abrir App](https://img.shields.io/badge/App%20Online-GitHub%20Pages-1b2a5b?style=for-the-badge)](https://ziloxx.github.io/Letra-a-Fuente/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178c6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61dafb?style=for-the-badge&logo=react&logoColor=0b172a)](https://react.dev/)
[![Licencia MIT](https://img.shields.io/badge/Licencia-MIT-c84b31?style=for-the-badge)](LICENSE)

Aplicación web para convertir tu letra manuscrita en una tipografía instalable (`.otf`) directamente desde el navegador, usando dos fotos de la plantilla impresa o dibujando cada letra en pantalla.

👉 **[Abrir la aplicación online (sin registro ni servidor)](https://ziloxx.github.io/Letra-a-Fuente/)** — Podés cargar una letra de ejemplo para probar el flujo o dibujar tus propias letras y descargar el archivo `.otf` al instante.

## Qué incluye

- **Dos modos de creación:** sacale fotos a la plantilla impresa o dibujá letra por letra con el dedo, lápiz táctil o mouse.
- **Doble variante automática:** cada minúscula se guarda en dos versiones distintas para que las letras repetidas (como `ll`, `rr`, `ss`) no salgan idénticas y el texto se vea natural.
- **Edición letra por letra:** combiná fotos y dibujo en una misma grilla para corregir cualquier carácter sin volver a empezar.
- **Ajuste de perspectiva y sensibilidad:** endereza fotos tomadas con celular aunque estén inclinadas, con opción de ajuste manual de esquinas e intensidad de tinta.
- **Vista previa y exportación:** probá frases sobre distintos papeles, guardá una imagen de muestra o descargá tu fuente lista para usar en Windows, macOS, Word, Canva, Photoshop o páginas web.
- **Cinco idiomas:** la interfaz y la plantilla imprimible están en inglés, español, portugués, francés y alemán. Cada plantilla lleva una marca de idioma, así que la app reconoce sola qué hoja fotografiaste aunque esté en otro idioma.
- **Kit web:** un `.zip` con la fuente, una página de ejemplo que se abre con doble clic y un script que alterna las dos versiones de cada letra.
- **Funciona sin conexión:** se puede instalar como app y no depende de ningún sitio externo (las tipografías de la interfaz vienen incluidas).
- **Guardado automático local:** todo se procesa y se guarda en tu propio dispositivo, sin cuentas ni servidores externos.

## Tecnologías y arquitectura

- **Interfaz:** React 19, TypeScript, Vite y Lucide Icons, con tipografías locales (`@fontsource/fraunces`, `@fontsource/plus-jakarta-sans`, `@fontsource/jetbrains-mono`).
- **Procesamiento de imagen y vectorización:** corrección homográfica de perspectiva, umbralizado adaptativo por brillo del papel, trazado en Web Worker, suavizado con `perfect-freehand` y soporte HEIC (`heic2any` cargado bajo demanda).
- **Compilación tipográfica:** generación de fuentes OpenType (`.otf`) con tabla `calt` de alternancia contextual en `opentype.js` y empaquetado de kit web con `fflate`.
- **Persistencia y modo offline:** almacenamiento local en `IndexedDB` + Service Worker (`public/sw.js`) con manifiesto precacheado por hash de build.

## Uso local

Requiere Node.js 18 o superior.

```bash
npm install
npm run dev
```

En Windows PowerShell, si la política de ejecución bloquea `npm.ps1`, usá `npm.cmd` (por ejemplo `npm.cmd install` y `npm.cmd run dev`).

## Scripts disponibles

- `npm run dev`: inicia el entorno local de desarrollo.
- `npm run build`: verifica tipos y genera la versión estática lista para publicar en `dist/`.

## Publicación

El repositorio incluye un flujo automático de GitHub Actions ([`.github/workflows/pages.yml`](.github/workflows/pages.yml)) que compila `dist/` y publica la aplicación en GitHub Pages en cada push a `main`.

## Licencia

[MIT](LICENSE). Las bibliotecas y tipografías de terceros mantienen sus propias licencias: ver [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md).
