# Letra a Fuente

Aplicación web para convertir tu letra manuscrita en una tipografía instalable (`.otf`) directamente desde el navegador, usando dos fotos de la plantilla impresa o dibujando cada letra en pantalla.

## Qué incluye

- **Dos modos de creación:** sacale fotos a la plantilla impresa o dibujá letra por letra con el dedo, lápiz táctil o mouse.
- **Doble variante automática:** cada minúscula se guarda en dos versiones distintas para que las letras repetidas (como `ll`, `rr`, `ss`) no salgan idénticas y el texto se vea natural.
- **Edición letra por letra:** combiná fotos y dibujo en una misma grilla para corregir cualquier carácter sin volver a empezar.
- **Ajuste de perspectiva y sensibilidad:** endereza fotos tomadas con celular aunque estén inclinadas, con opción de ajuste manual de esquinas e intensidad de tinta.
- **Vista previa y exportación:** probá frases sobre distintos papeles, guardá una imagen de muestra o descargá tu fuente lista para usar en Windows, macOS, Word, Canva, Photoshop o páginas web.
- **Guardado automático local:** todo se procesa y se guarda en tu propio dispositivo, sin cuentas ni servidores externos.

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
- `npm test`: ejecuta las pruebas automatizadas del motor de escaneo, vectorización y generación de fuentes.

## Publicación

El resultado de `npm run build` (`dist/`) es una web estática lista para desplegar en Vercel, Cloudflare Pages, Netlify o GitHub Pages.

## Licencia

[MIT](LICENSE)
