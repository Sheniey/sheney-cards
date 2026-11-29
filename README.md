# Astro Starter Kit: Minimal

```sh
pnpm create astro@latest -- --template minimal
```

> 🧑‍🚀 **Seasoned astronaut?** Delete this file. Have fun!

## 🚀 Project Structure

Inside of your Astro project, you'll see the following folders and files:

```text
/
├── public/
├── src/
│   └── pages/
│       └── index.astro
└── package.json
```

Astro looks for `.astro` or `.md` files in the `src/pages/` directory. Each page is exposed as a route based on its file name.

There's nothing special about `src/components/`, but that's where we like to put any Astro/React/Vue/Svelte/Preact components.

Any static assets, like images, can be placed in the `public/` directory.

## 🧞 Commands

All commands are run from the root of the project, from a terminal:

| Command                   | Action                                           |
| :------------------------ | :----------------------------------------------- |
| `pnpm install`             | Installs dependencies                            |
| `pnpm dev`             | Starts local dev server at `localhost:4321`      |
| `pnpm build`           | Build your production site to `./dist/`          |
| `pnpm preview`         | Preview your build locally, before deploying     |
| `pnpm astro ...`       | Run CLI commands like `astro add`, `astro check` |
| `pnpm astro -- --help` | Get help using the Astro CLI                     |

## 👀 Want to learn more?

Feel free to check [our documentation](https://docs.astro.build) or jump into our [Discord server](https://astro.build/chat).

## Cumpleaños de Dafne

La experiencia está disponible en `/birthday/dafne`. Para añadir la felicitación
locutada, coloca el audio en `public/sounds/dafne-congrats-hello-kitty.mp3`; el
texto sigue visible mientras el archivo no esté disponible. Algunos navegadores
bloquean la música automática hasta que la persona active el sonido.
El regalo y la casa son escenas 3D; los botones también permiten visitar las
habitaciones. El menú «Easter Eggs» permite abrir los mensajes del conejo y del
gato o visitar el enlace del basurero sin depender del render.
Las etiquetas de los personajes también permiten acceder a esos secretos.
Para comprobar la visibilidad e interacción de los modelos, ejecuta
`pnpm test`.
