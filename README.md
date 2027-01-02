# Rubik's Cube Trainer · Würfelwerk

Interactive, browser-based 3×3 Rubik's Cube solver and trainer. Learn the beginner's layer-by-layer method with a real cube, rather than simply copying an optimal solution.

**Website:** <https://antonmil.github.io/rubikscube/>

**F2L-Trainer:** <https://antonmil.github.io/rubikscube/dist/f2l/> · [Lernkartei](https://antonmil.github.io/rubikscube/dist/f2l/?mode=learn)

## Features

- Scan a cube with your camera or uploaded photos, or enter its colors manually.
- Assemble the six faces and validate the cube configuration.
- Follow individual moves or entire algorithms, with a visual cube and piece targets.
- Use the recommended front face for familiar beginner algorithms, or select a different front face.
- Correct the cube state during a lesson and recalculate the solution.
- Practice F2L pairs with an interactive 3D cube and step-by-step solutions for all 384 configurations after the white cross.
- Learn with flashcards: hidden solutions, category-specific hints, incremental move blocks, solution validation and adaptive repetition with locally stored progress.

The interface is in German. Camera frames and photos are processed locally in your browser; the app does not require a backend.

## Run locally

No dependencies or build step are needed. From the repository root:

```sh
python3 -m http.server 8000 --directory dist
```

Open <http://localhost:8000>. Camera access requires a secure context (HTTPS or localhost) and browser permission.

To deploy the app, serve the contents of `dist/` on any static web host over HTTPS.

## Tests

With Node.js 18 or newer:

```sh
node --test tests/*.test.js
```

The tests cover solver sequences, orientation transformations, face assembly and color classification. Real-world camera recognition can still be affected by lighting, blur, occlusion and camera quality; check the captured colors before solving.

## License

MIT — see [LICENSE](LICENSE).
