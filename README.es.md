# Lounn Partner SDK

[English](README.md)

Integra el **widget para partners de Lounn** en tu propia plataforma con una sola
etiqueta `<script>`. El widget permite a tu equipo (el personal del partner, no a las
empresas) dar de alta empresas, cargarlas en masa por CSV, seguir su estatus, revisar
ofertas, subir documentos de KYC y reenviar el link de onboarding co-branded, sin
integrar la API de partners de Lounn.

El SDK es un script pequeño y sin dependencias (unos 5 KB minificado, 2.5 KB gzip) que:

- monta el iframe del widget servido por Lounn dentro del contenedor que elijas;
- ajusta la altura del iframe automáticamente a su contenido;
- entrega los eventos del widget a un callback y como `CustomEvent` del DOM;
- solo acepta mensajes del origen de Lounn y de su propio iframe.

## Requisitos

1. Tu organización es una organización partner (broker) en Lounn y tienes su **client id** (un UUID).
2. **Lounn dio de alta tu(s) dominio(s)** para el widget. Envía a tu contacto de Lounn los
   orígenes exactos donde se embeberá (por ejemplo `https://app.example.com`). El widget
   no carga en ningún otro origen y está apagado mientras la lista esté vacía.
3. Tu personal inicia sesión dentro del widget con su cuenta de broker de Lounn (email + código de un solo uso).
4. La página debe servirse por `https://`. Si tu sitio envía una Content Security Policy,
   permite `frame-src https://app.lounn.mx` y `script-src https://cdn.jsdelivr.net`.

## Inicio rápido

### Etiqueta script (montaje automático)

```html
<div id="lounn-widget"></div>

<script
  src="https://cdn.jsdelivr.net/gh/LounnMX/lounn-partner-sdk@1/dist/partner-sdk.min.js"
  data-client-id="TU-CLIENT-ID"
  data-container="#lounn-widget"
  data-primary-color="#0055FF"
  data-logo-url="https://www.example.com/logo.svg"
  data-partner-name="Example"
></script>

<script>
  document.getElementById('lounn-widget').addEventListener('lounn-partner:company.created', (event) => {
    console.log('Empresa creada', event.detail.companyUuid);
  });
</script>
```

`@1` siempre sirve la última `1.x` publicada (nunca una `2.x` que rompa tu integración), así
que recibes las correcciones sin tocar tu página. **No** le pongas `integrity`: sus bytes
cambian en cada publicación y el navegador lo bloquearía. jsDelivr actualiza `@1` minutos
después de cada release (el release lo purga), pero un navegador que ya lo cargó puede
conservar su copia hasta 7 días.

Si tu política de seguridad exige [Subresource Integrity](https://developer.mozilla.org/es/docs/Web/Security/Subresource_Integrity),
fija una versión exacta, que nunca cambia; su hash `integrity` se publica en las notas de su
[GitHub Release](https://github.com/LounnMX/lounn-partner-sdk/releases):

```html
<script src="https://cdn.jsdelivr.net/gh/LounnMX/lounn-partner-sdk@v1.0.0/dist/partner-sdk.min.js"
  integrity="sha384-..." crossorigin="anonymous"></script>
```

Si omites `data-container`, el widget se inserta justo después de la etiqueta script.

### Etiqueta script (programático)

```html
<div id="lounn-widget"></div>
<script src="https://cdn.jsdelivr.net/gh/LounnMX/lounn-partner-sdk@1/dist/partner-sdk.min.js"></script>
<script>
  const widget = LounnPartner.mount({
    container: '#lounn-widget',
    clientId: 'TU-CLIENT-ID',
    theme: { primaryColor: '#0055FF', logoUrl: 'https://www.example.com/logo.svg', partnerName: 'Example' },
    onReady: ({ organizationName }) => console.log('Widget listo para', organizationName),
    onEvent: (name, data) => console.log(name, data),
  });

  // Después, por ejemplo cuando tu SPA sale de la página:
  // widget.unmount();
</script>
```

### Módulo ES

```js
import { mount } from 'https://cdn.jsdelivr.net/gh/LounnMX/lounn-partner-sdk@1/dist/partner-sdk.esm.js';

const widget = mount({
  container: document.getElementById('lounn-widget'),
  clientId: 'TU-CLIENT-ID',
  onEvent(name, data) {
    if (name === 'session.expired') console.info('El usuario debe iniciar sesión de nuevo');
  },
});
```

El módulo ES no se monta automáticamente. Las declaraciones de TypeScript se incluyen en
cada commit etiquetado en `dist/types/`.

## Opciones

| Opción               | Tipo                            | Requerida | Descripción                                                                 |
| -------------------- | ------------------------------- | --------- | --------------------------------------------------------------------------- |
| `container`          | `HTMLElement \| string`         | sí        | Elemento, o selector CSS, que contendrá el iframe.                          |
| `clientId`           | `string`                        | sí        | Client id de tu organización (UUID).                                        |
| `theme.primaryColor` | `string`                        | no        | Color hex, `#RGB` o `#RRGGBB`.                                               |
| `theme.logoUrl`      | `string`                        | no        | URL absoluta `https://` de tu logo.                                         |
| `theme.partnerName`  | `string`                        | no        | Nombre de tu marca (máximo 100 caracteres).                                 |
| `onReady`            | `(info) => void`                | no        | Se llama cuando el widget cargó. `info = { organizationName }`.             |
| `onEvent`            | `(name, data) => void`          | no        | Se llama con cada evento del widget (ver abajo).                            |
| `baseUrl`            | `string`                        | no        | Origen de Lounn. Por defecto `https://app.lounn.mx`; `https://staging.lounn.mx` para pruebas. |

`mount` regresa `{ unmount() }`. `unmount()` quita el iframe y todos los listeners; se puede
llamar más de una vez. Solo se puede montar un widget por contenedor a la vez.

Si una opción es inválida, `mount` lanza un `TypeError` antes de modificar el DOM. Con la
etiqueta script de montaje automático, el error se escribe en la consola.

Atributos de la etiqueta script: `data-client-id` (requerido, activa el montaje automático),
`data-container`, `data-primary-color`, `data-logo-url`, `data-partner-name`, `data-base-url`.

## Eventos

Los eventos llegan a `onEvent(name, data)` y se emiten en el contenedor como un
`CustomEvent` (con bubbling) llamado `lounn-partner:<name>` con `event.detail = data`.

| Nombre            | `data`                                                     | Cuándo                                          |
| ----------------- | ---------------------------------------------------------- | ----------------------------------------------- |
| `company.created` | `{ companyUuid, status }`                                  | Se dio de alta una empresa (individual o CSV).  |
| `offer.accepted`  | `{ companyUuid, applicationUuid, offerUuid, status }`      | Se aceptó una oferta.                           |
| `offer.declined`  | `{ companyUuid, applicationUuid, offerUuid, status }`      | Se rechazó una oferta.                          |
| `session.expired` | `{}`                                                       | La sesión terminó; hay que iniciar sesión de nuevo. |

El contenedor también recibe `lounn-partner:ready` con `{ organizationName }`.
Los eventos solo llevan identificadores y estatus; usa la API de partners si necesitas más datos.
Versiones futuras pueden agregar eventos, así que ignora los que no manejes.

## Seguridad

- **Validación de origen.** El SDK solo acepta un mensaje si `event.origin` es el origen de
  Lounn, `event.source` es el iframe que creó y el mensaje tiene el formato esperado
  (`source: 'lounn-partner-widget'`, `version: 1`). Todo lo demás se ignora.
- **Dominios permitidos.** Lounn sirve el widget con `Content-Security-Policy: frame-ancestors`
  y solo los orígenes habilitados para tu organización, así que el navegador se niega a
  mostrarlo en otro sitio. El widget también valida el origen que lo embebe y solo le envía mensajes a él.
- **Sin secretos en la página.** El client id es público. Los usuarios se autentican dentro
  del iframe y su sesión vive en el almacenamiento del iframe, nunca expuesta a tu página.
- **Subresource Integrity (opcional).** El `@1` recomendado confía en lo que Lounn publique.
  Para que el navegador rechace cualquier archivo que no hayas verificado, fija `@vX.Y.Z` con el
  hash `integrity` de sus notas de release.
- **De la página al widget.** En esta versión el SDK no envía mensajes al widget.

¿Encontraste una vulnerabilidad? Consulta [SECURITY.md](SECURITY.md).

## Navegadores

Versiones actuales de Chrome, Edge, Firefox y Safari (ES2017).

## Versionado

El SDK sigue [Semantic Versioning](https://semver.org/lang/es/). Cada release es un tag de git
`vX.Y.Z` que contiene los archivos compilados de `dist/`, servidos por jsDelivr en
`https://cdn.jsdelivr.net/gh/LounnMX/lounn-partner-sdk@vX.Y.Z/dist/partner-sdk.min.js`
(inmutable). `@1` (o `@1.2` para una línea menor) resuelve al último tag que coincida.
`dist/` no se versiona en `main`. Consulta el [CHANGELOG.md](CHANGELOG.md).

El SDK y el widget usan un protocolo versionado (`version: 1`); los cambios incompatibles
del protocolo saldrán en una nueva versión mayor del SDK.

## Desarrollo

```sh
npm ci
npm run lint    # verificación de tipos
npm test        # vitest + jsdom
npm run build   # dist/partner-sdk.min.js, dist/partner-sdk.esm.js, dist/types
```

`examples/index.html` muestra una integración completa. Después de `npm run build`, sirve el
repositorio por HTTP (por ejemplo `python3 -m http.server 8080`) y abre
`http://localhost:8080/examples/`.

### Publicar una versión

1. Actualiza `version` en `package.json` y mueve las entradas del `CHANGELOG.md` a `## [X.Y.Z] - AAAA-MM-DD`. Haz merge a `main`.
2. Etiqueta ese commit de `main` y sube el tag:
   ```sh
   git tag vX.Y.Z && git push origin vX.Y.Z
   ```
3. El [workflow de release](.github/workflows/release.yml) valida la versión, corre las
   pruebas, compila, agrega `dist/` en un commit de build encima del commit etiquetado, mueve
   el tag a ese commit, crea el GitHub Release con ambos archivos y sus hashes SRI, y purga la
   caché de jsDelivr del alias `@<mayor>` para que sirva la versión nueva.

Crea el tag con git (no desde la página de Releases) y no muevas ni borres un tag
publicado: jsDelivr guarda en caché los archivos de un tag de forma permanente.

## Licencia

[MIT](LICENSE)
