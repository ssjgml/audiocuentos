# Los tres cerditos y el hacker feroz

Audiocuento ilustrado de 12 páginas, portada y contraportada. El lector funciona con HTML, CSS y JavaScript en un navegador moderno.

## Leer el cuento

Extrae todo el ZIP en una carpeta y abre `index.html` desde esa carpeta. Las imágenes y la narración se cargan desde `assets`. Conserva la estructura de archivos al mover o compartir el cuento. En navegadores gestionados que impiden abrir archivos HTML locales, se puede servir la carpeta por HTTP desde cualquier servidor estático.

- Usa las flechas de la pantalla o del teclado para avanzar y retroceder. En una pantalla táctil también puedes deslizar la ilustración o el texto de lado a lado.
- Pulsa el botón triangular o la barra espaciadora para iniciar o pausar la narración. Tras iniciarla, pasar de página reproduce la pista correspondiente. Puedes escuchar una página concreta con el botón de altavoz junto a su título.
- En modo **Manual**, el lector se detiene al terminar la última pista de la vista. En modo **Automática**, continúa a la vista siguiente. En una doble página se escuchan primero las dos páginas en orden.
- El botón de repetición vuelve al principio de la pista actual. Usa el altavoz y el deslizador de la barra inferior para silenciar o ajustar el volumen. Algunos navegadores móviles delegan el volumen al dispositivo.
- El indicador de página abre un selector. Las teclas Inicio y Fin llevan a las cubiertas. Si el navegador no ofrece pantalla completa, el botón amplía el lector hasta los límites de la ventana.
- La doble página se usa en pantallas de más de 700 píxeles CSS. En pantallas más estrechas se muestra una sola página.

## Crear un cuento nuevo

1. Duplica esta carpeta y edita `cuento.json`. Usa un título, un código de idioma y una lista ordenada de páginas.
2. Usa `cover` para la primera página y `back` para la última. Las páginas de la historia llevan `page`.
3. Asigna un `id` único a cada página y guarda una imagen y un MP3 por página. Las rutas `image` y `audio` son relativas a `index.html`.
4. Escribe el título, los párrafos y un texto alternativo breve para la imagen. Si quieres que el lector resalte el texto, añade el inicio y fin, en segundos, al título y a cada párrafo narrado. Puedes omitir esas marcas si tu audio no está sincronizado.
5. En la carpeta del cuento, ejecuta `node scripts/preparar-cuento.mjs` con Node.js para regenerar `cuento-data.js` cada vez que cambies el JSON. Este archivo permite cargar el contenido cuando el navegador abre el HTML directamente desde el disco. Node.js solo se necesita para preparar nuevos cuentos.
6. Abre `index.html`, recorre las páginas y escucha las pistas. Para distribuir el resultado, conserva juntos el HTML, el CSS, los dos JavaScript y la carpeta de recursos. Incluye el JSON, el generador y esta guía si lo compartirás como plantilla editable.

Ejemplo de página dentro de la lista `pages`:

```json
{
  "id": "01-sorpresa",
  "type": "page",
  "title": "Una sorpresa",
  "titleTiming": { "start": 0.15, "end": 1.8 },
  "paragraphs": [
    { "text": "Era una mañana de otoño.", "start": 2.2, "end": 4.9 }
  ],
  "image": "assets/illustrations/01-sorpresa.webp",
  "alt": "Tres amigos pasean por un bosque de otoño.",
  "audio": "assets/audio/01-sorpresa.mp3"
}
```

Los párrafos que comienzan con «Tu turno.» se distinguen visualmente. Si el cuento va a reproducirse en modo automático, deja una pausa al final del MP3 de esas páginas para que el público tenga tiempo de responder.

[Créditos de la narración](assets/audio/CREDITOS.md)
