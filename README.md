# IMP SKINS

Skins 8-bit para VS Code, con un panel propio en la barra izquierda. Ahí aplicas una skin con un clic, creas las tuyas eligiendo colores y las compartes con tus amigos. Es gratis y no necesitas cuenta.

## Qué trae

- **Unidad-06**: azul marino con naranjo, barra de estado naranja y cursor de bloque.
- **Arena Momia**, **Fósforo Verde** y **Papel Retro** (clara).
- **Modo retro**: fuente pixel *Departure Mono* en el editor, la terminal y las ventanas de chat (Claude Code, Copilot), cursor de bloque y minimapa en bloques. El tamaño de la letra se elige con una lámpara de agua con burbujas.
- **Editor de skins**: 13 colores con vista previa en vivo.
- **Compartir**: como código para pegar en un chat o como archivo `.impskin.json`.
- **Galería online** opcional para un grupo de amigos.

## Instalar

**Desde el Marketplace**: si ya está publicada, busca "IMP SKINS" en el panel de Extensiones y pulsa *Install*.

**Desde un archivo `.vsix`** (si un amigo te lo pasó):

1. En VS Code abre Extensiones.
2. Pulsa el menú `···` arriba a la derecha.
3. Elige **Install from VSIX...** y selecciona el archivo.

Después verás el ícono de la paleta en la barra izquierda.

## Usar

1. Abre el panel **IMP SKINS** (ícono de paleta).
2. Pulsa **APLICAR** en cualquier skin.
3. Para crear la tuya, usa **+ NUEVA SKIN** o **DUPLICAR** una existente. Cambia los colores y pulsa **PROBAR** o **GUARDAR**.
4. **MI TEMA ANTERIOR** te devuelve al tema que tenías antes.

### Modo retro

Pulsa **INSTALAR FUENTE** y después **ACTIVAR**. Tras instalar la fuente, cierra VS Code por completo y vuelve a abrirlo. Para cambiar el tamaño, arrastra el agua de la lámpara o usa las flechas. Los tamaños 11 y 22 se ven pixel perfecto.

## Compartir skins

| Quieres... | Haz esto |
| --- | --- |
| Mandar tu skin por WhatsApp o Discord | **CÓDIGO** copia un texto `IMP1.…` al portapapeles; pégalo en el chat. |
| Mandarla como archivo | **ARCHIVO** guarda un `.impskin.json`. |
| Agregar la skin de un amigo | **IMPORTAR** → pega el código o abre su archivo. |

### Galería del grupo (opcional)

Una persona del grupo publica un archivo `gallery.json` en un lugar público, como un repositorio de GitHub:

```json
{ "skins": [ { "name": "Mi skin", "author": "Ana", "dark": true, "palette": { "bg": "#0b1638", "...": "..." } } ] }
```

Cada uno pega la dirección *Raw* de ese archivo en **GALERÍA ONLINE → CONFIGURAR** (ajuste `impSkins.galleryUrl`). Para sumar una skin a la galería, se agrega su contenido (lo que guarda **ARCHIVO**) a la lista `skins`.

## Límites

VS Code solo deja cambiar los colores y la fuente del editor y la terminal. La fuente de los menús y la forma de los botones de la interfaz no se pueden cambiar sin modificar la instalación de VS Code, y IMP SKINS no lo hace.

## Licencias

Código bajo licencia MIT. La fuente Departure Mono es de Helena Zhang, bajo SIL Open Font License 1.1 (`fonts/OFL.txt`).
