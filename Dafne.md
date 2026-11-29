
Bíen, tu trabajo será entregar los diferentes prompts necesarios para que tus "subordinados" agentes puedan ejecutar la siguiente petición de la forma más fiel y precisa posible, con flexibilidad para propuestas y mejoras tuyas.

# Contexto
Se pretende crear una página web de felicitación de cumpleaños para Dafne.

## Los requisitos son:
1. Colores permitidos: Pink (#ffc0cb), Misty Rose (#ffe4e1), Light Pink (#ffb6c1), Hot Pink (#ff69b4) y Pale Violet Red (#db7093), además puedes usar colores como negro, blanco y gris.
2. Tipografía permitida: "Geist", de ahí en adelante cualquier otra fuente que contraste bien con ella.
3. Los iconos están a tu elección, siempre y cuando se integren bien con el estilo visual festivo y alegre de la página.
4. Estilo visual: La página debe tener un diseño alegre y festivo, con elementos decorativos que reflejen la personalidad de Dafne, como confetti, y la temática de cumpleaños.
5. El contenido de página debe estar hardcodeado y en español.
6. Útiliza animaciones y efectos visuales para mejorar la experiencia del usuario, como transiciones suaves, animaciones de elementos y componentes, y efectos sonoros.
7. Se procura que sea ciertamente interactiva, con elementos que respondan a las acciones del usuario y generen una experiencia dinámica y envolvente.
8. Menciona que utilicen skills explicitamente, indicando qué habilidades o conocimientos específicos se requieren para implementar cada parte de la página.

## Los datos generales de la página son:
- El título será "FC: Dafne ❤️"
- Responsive.
- Algo de accesibilidad, no en el sentido de teclado, sino en el sentido de parpadeos, contrastes y efectos visuales que puedan guiar al usuario durante la interacción con la página, asegurando que todos los usuarios puedan disfrutar de la experiencia de manera cómoda y segura.
- No i18n. Todo en español.
- Contenido y texto hardcodeado. Se pueden usar componentes de React para organizar el contenido en `src/components/*`.
- Path de la página: `src/pages/birthday/dafne.astro`
- Del SEO: incluir meta tags, descripción, OG tags... me encargaré de definirlos yo personalmente, exceptuando los meta de título, el favicon (`public/favicon.jpg`) y de view port.

## Las tecnologias son:
- Astro.js
- React (puedes crear otros archivos e importarlas a Astro.js)
- Tailwind CSS
- Tailwind Animations
- Three.js
- Motion.dev
- Anime.js
- Confetti.js
- Web Audio API (javascript)
- Shaders personalizados (GLSL) para efectos visuales en Three.js
- Control de cámara y navegación en Three.js (orbit controls, zoom, pan)
- etc... lo que tu ocupes.

## La Ruta del Usuario:
(explicación burda... mejorala en los prompts) La ídea es que el usuario cuando entre aparezca una pantalla de carga oscura, de fondo se reproducira una canción (`public/music/say_so.mp3`) con un efecto de opacidad, como si estubiera oscuro, empezando desde el segundo 5 y con autoplay y repeat; también para esta pantalla se mostrarán algunos trasos de color rosa y en la parte inferior en medio haya una caja de regalo, este comenzara a tambalearse hasta que el usuario haga clic en ella o después de 30 segundos para que se abra automáticamente... soltando confetti, quitandole el filto de oscuridad/opacidad de la canción antes dicha, para que ahora suene normal, y entonces revelando el contenido de la página con una transición suave de la pantalla oscura elevandose como si de una cortina se tratara.
Con la pantalla desbloqueada te encontrarás con una casa rosa hecha en Three.js que recuerda a la casa de Hello Kitty (`/hello-kitty-house.png`), podrás moverla de izquierda, derecha, arriba y abajo con el ratón y pantalla táctil. En la imágen ilustrativa no se muestra la parte de atrás de la casa, pero te dire que esta debe ser simplemente una pared lisa, sin ventanas ni puertas. La idea es que el usuario le pueda dar clic a una de las dos puertas que se encuentan en la parte de enfrente de la casa (se ven en la imagen ilustrativa), la puerta de enfrente hará que desaparezca el render de la casa y solamente cargara una imagén... la cocina, si dividieramos la imagen en 5 coordenadas en "y" y "x", quíero que desde la coordenada y=2 hasta y=-2 y con x=1 se muestre exactamente como `/lifecount.png` donde se muestra los años, días, horas, minutos y segundos de vida de Dafne desde que nacío, en esa imagen se muestra una foto de la persona en un marco circular que te lleva la instagram de la persona (`src/components/MainPhoto.astro`) y a la izquierda se muestra el nombre de la persona, abajo de eso "¡Felicidades, has sobrevivido!" y aún más abajo el contador (`src/components/LifeCount.astro`), todo lo demás como el bóton de reproducir mañanitas "Reproducir ..." o los typewriter labels (`src/components/TypewrittingEffect.astro`) "Eres ..." no seran incluidos a diferencia de las demás páginas en `/src/pages/birthday`. En cuanto a la segunda puerta que esta en la parte superior de la puerta de enfrente y un poco a la izquierda, en el balcón, te llevará a otra imagén similar a la puerta de enfrente, pero está contara con la imagen del dormitorio, siguiendo la misma lógica de coordenadas... de la coordenada y=2 hasta y=-1 y con x=-1.5 hasta x=1.5 quiero un cuadro de dialogo donde la flecha apunte a la coordenada x=-2 más o menos... ahí se encuentra una figura de Hello Kitty mirando a la pantalla, el cuadro de dialogo dira un mensaje de felicitación generado por tí de acuerdo a la seccion "Filosofía de Dafne" más abajo... y a la par de que se muestre el texto en el cuadro de dialogo con un efecto de escritura se reproducira con la voz de hello kitty el mismo texto a la par que se muestre o algo más lento, de cualquier manera aun no esta generado el sonido tts ya que ocupo el texto que me vayas a genenerar además de los prompts para los otros agentes por lo que solo te dejo el path donde pondre el audio tts de hello kitty cuando lo termine de generar: `public/sounds/dafne-congrats-hello-kitty.mp3`.
El mensaje de felicitación debe ser cálido, alegre y reflejar la personalidad de Hello Kitty para Dafne.
Si crees pertinente, puedes incluir cuadros de textos o guias visuales e interactivas para guiar al usuario a través de la experiencia.

Cosas mínusculas como los tiempos de animaciones, los delays, los filtros o shaders, el fondo de la pantalla desbloqueada, el color del texto, componentes en sí, los elementos interactivos, etc., serán a tu criterio, te dejo libertad creativa. Y como abrás notado, no existe practicamente el scroll, por lo que toda la interacción y el contenido deben estar contenidos dentro de la vista inicial.

## Filosofía de Dafne:
Dafne es una chica que va a cumplir 16 años el 29 de Noviembre, ya que nacio el 29 de Noviembre del 2010. Sus mejores amigas son Evelyn y Kareli, y ellas siempre la acompañan en sus aventuras y momentos divertidos.
A ojos de Kareli, Dafne es una chica muy divertida, alegre, no tiene vergüenza de hacer cosas graciosas, le gusta el kpop, le gusta mucho estar con sus amigas, le gusta maquillarse, también le gusta mucho el pozole verde y la considera muy "kawaii".
A ojos de Evelyn, Dafne es platicadora, si alguien le cae mal, al poco rato dice las cosas sin rodeos, prefiere estar más tiempo con amigas que con su familia, pero le gusta mucho quedarse en su casa viendo podcast de terror, también le gusta mucho tomarse fotos y arreglarse solo para las fotos, y le gusta mucho bailar.
Instagram de Dafne: `https://www.instagram.com/d4fne2010/`

# Recursos
1. `public/music/say_so.mp3` - Canción de fondo para la pantalla de carga.
2. `public/photos/dafne/dafne-photo.png` - Imagen de frente de Dafne.
3. `public/photos/dafne/dafne-zoom-in.png` - Imagen de fente de Dafne pero más cercana (zoom in).
4. `public/photos/dafne/hello-kitty-house-kitchen.png` - Imagen de la cocina de la casa de Hello Kitty.
5. `public/photos/dafne/hello-kitty-house-bedroom.png` - Imagen del dormitorio de la casa de Hello Kitty.
6. `public/sounds/dafne-congrats-hello-kitty.mp3` - Audio TTS de Hello Kitty felicitando a Dafne.
