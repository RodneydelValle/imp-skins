# Cómo sumarte a IMP SKINS

Guía para el amigo que se une al proyecto. La primera vez toma unos 10 minutos.
IMP SKINS es JavaScript simple: no tiene dependencias ni `npm install`.

## La primera vez

1. **Acepta la invitación.** Te llega un correo de GitHub que dice que te invitaron a colaborar en `imp-skins`.
   Si no lo encuentras, entra con tu cuenta a https://github.com/RodneydelValle/imp-skins/invitations.
2. **Instala** (todo con las opciones por defecto):
   - Git: https://git-scm.com
   - Node.js, versión LTS: https://nodejs.org (solo lo usa `node scripts/build.js`)
   - VS Code, si no lo tienes.
3. **Descarga el proyecto** en una carpeta normal, **fuera de OneDrive o Dropbox** (por ejemplo `C:\proyectos`):

   ```
   cd C:\proyectos
   git clone https://github.com/RodneydelValle/imp-skins.git
   ```

   La primera vez que Git hable con GitHub se abre el navegador para que inicies sesión.
4. **Pruébalo.** En VS Code abre la carpeta `imp-skins` (Archivo → Abrir carpeta) y pulsa **F5**.
   Se abre una segunda ventana con el título **[Extension Development Host]**. Esa ventana usa IMP SKINS tal como
   está en tu carpeta, aunque ya la tengas instalada desde el Marketplace. Cada vez que cambies algo, ciérrala y
   vuelve a pulsar F5.

## Agregar una skin que venga incluida

Una skin son 13 colores. Las que vienen con la extensión están en la lista `PRESETS` de `lib/skins.js`.

1. En la ventana de prueba, abre el panel **IMP SKINS**, pulsa **+ NUEVA SKIN** y elige los colores.
2. Pulsa **GUARDAR** y después **ARCHIVO**. Se guarda un `.impskin.json` con los colores.
3. Copia esos datos a `lib/skins.js`, como un bloque más dentro de `PRESETS`:

   ```js
   {
     id: 'neon',               // corto, en minúsculas, sin espacios y distinto de los demás
     name: 'Neón Nocturno',
     author: 'tu apodo',
     dark: true,               // false si es una skin clara
     palette: {
       bg: '#...', bgDeep: '#...', surface: '#...', primary: '#...',
       accent: '#...', text: '#...', muted: '#...', keyword: '#...',
       func: '#...', string: '#...', number: '#...', ok: '#...', error: '#...',
     },
   },
   ```

4. Pulsa F5 otra vez. Tu skin tiene que aparecer en el panel con **★ incluida** y aplicarse con **APLICAR**.
5. Agrégala a la lista «Qué trae» del `README.md` y anótala en `CHANGELOG.md`, bajo `## Próxima versión`.
   Si ese título no existe, créalo arriba de todo.

## Dónde está cada cosa

| Archivo | Qué hace |
| --- | --- |
| `lib/skins.js` | Las skins incluidas y cómo una paleta se convierte en un tema completo |
| `extension.js` | Comandos, aplicar skins, importar, compartir, galería y modo retro |
| `media/panel.js` y `media/panel.css` | El panel lateral: botones, tarjetas y editor de colores |
| `media/lampara.js` | La lámpara de agua con burbujas (tamaño de letra del modo retro). Para mirarla suelta, abre `pruebas/lampara.html` en el navegador |
| `package.json` | Lo que VS Code ve: nombre, temas, comandos y ajustes |
| `scripts/build.js` | Genera `themes/*.json`, `media/icon.svg` y `media/logo.png` |

- **No edites a mano** `themes/*.json`, `media/icon.svg` ni `media/logo.png`. Si cambias los colores de Unidad-06 o de
  Papel Retro, o el dibujo del ícono, corre `node scripts/build.js` y sube los archivos que cambien.
- VS Code solo deja cambiar los colores y la fuente del editor y la terminal. La forma de los botones y la fuente de
  los menús no se pueden cambiar desde una extensión.

## Cada vez que hagas un cambio

Trabajas en **tu propia rama** y Rodney acepta los cambios. Así nadie rompe lo del otro.

1. Trae lo último:

   ```
   git switch master
   git pull
   ```

2. Crea una rama con un nombre corto de lo que vas a hacer:

   ```
   git switch -c skin-neon
   ```

3. Haz el cambio y pruébalo con F5.
4. Sube tu rama:

   ```
   git add -A
   git commit -m "qué hice, en pocas palabras"
   git push -u origin skin-neon
   ```

5. Entra a https://github.com/RodneydelValle/imp-skins. Aparece una barra amarilla con el botón **Compare & pull request**.
   Púlsalo, escribe qué hiciste y pulsa **Create pull request**. Rodney lo revisa y lo acepta.
6. Para el siguiente cambio, vuelve al paso 1.

Si Rodney te pide un arreglo, hazlo en la misma rama y repite el paso 4. El pull request se actualiza solo.

## Quién publica

Solo Rodney sube IMP SKINS al Marketplace. Lo que aceptes en GitHub llega a los demás cuando él sube el número de
versión en `package.json`, arma el paquete con `npm run package` y lo sube. Por eso:

- No cambies `version`, `name` ni `publisher` en `package.json`.
- No subas archivos `.vsix`. El `.gitignore` ya los deja fuera.
- Antes de empezar algo grande, avisa qué parte vas a tocar.
