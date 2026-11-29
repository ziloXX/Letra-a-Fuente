# Third-party licenses

Letra a Fuente ships the following third-party software and fonts. Each one keeps its own license; the
full license texts are included with every package inside `node_modules/` and at the links below.

## Software

| Package | Version | License | Source |
| --- | --- | --- | --- |
| react, react-dom | 19.x | MIT | https://github.com/facebook/react |
| opentype.js | 1.3.x | MIT | https://github.com/opentypejs/opentype.js |
| fflate | 0.8.x | MIT | https://github.com/101arrowz/fflate |
| perfect-freehand | 1.2.x | MIT | https://github.com/steveruizok/perfect-freehand |
| lucide-react | 0.475.x | ISC | https://github.com/lucide-icons/lucide |
| heic2any | 0.0.4 | MIT | https://github.com/alexcorvi/heic2any |
| libheif (bundled inside heic2any) | — | LGPL-3.0 | https://github.com/strukturag/libheif |

### libheif (LGPL-3.0)

`heic2any` contains a compiled build of **libheif** by struktur AG, used only to open iPhone photos in
the browser. libheif is licensed under the GNU Lesser General Public License, version 3
(https://www.gnu.org/licenses/lgpl-3.0.html). It is loaded as a separate, unmodified file
(`heic2any` is only downloaded when such a photo is opened), so it can be replaced with any compatible
build of `heic2any`/libheif. Its source code is available at https://github.com/strukturag/libheif.

## Fonts

| Font | Use | License | Source |
| --- | --- | --- | --- |
| Fraunces | App headings | SIL Open Font License 1.1 | https://github.com/undercasetype/Fraunces (via @fontsource/fraunces) |
| Plus Jakarta Sans | App text | SIL Open Font License 1.1 | https://github.com/tokotype/PlusJakartaSans (via @fontsource/plus-jakarta-sans) |
| JetBrains Mono | Code samples | SIL Open Font License 1.1 | https://github.com/JetBrains/JetBrainsMono (via @fontsource/jetbrains-mono) |
| DejaVu Sans | Printed text on the PDF templates (embedded subset) | Bitstream Vera / DejaVu license (free, permissive) | https://dejavu-fonts.github.io/License.html |

The SIL Open Font License 1.1 text is available at https://openfontlicense.org. The fonts are served
from this site, unmodified, and are not sold on their own.

Fonts created by people with the app are their own work and are not covered by any of the licenses
above.
