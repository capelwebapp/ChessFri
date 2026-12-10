# ChessFri ♟

Academia de ajedrez que funciona en el navegador, también en el móvil: bots animales
con distintos ELO, revisión de partidas, problemas, aperturas, medio juego, finales,
"Mis errores", estadísticas y logros. Todo se guarda en el propio navegador.

## Publicar en GitHub Pages

```bash
cd ruta/a/ChessFri
git init
git add .
git commit -m "ChessFri"
gh repo create chessfri --public --source=. --push
gh api -X POST "repos/$(gh api user -q .login)/chessfri/pages" -f "source[branch]=main" -f "source[path]=/"
```

En 1-2 minutos estará en `https://TU_USUARIO.github.io/chessfri/`.

## Instalar en el móvil
- iPhone (Safari): botón Compartir → "Añadir a pantalla de inicio".
- Android (Chrome): menú ⋮ → "Instalar aplicación" / "Añadir a pantalla de inicio".

## Licencias
Ver `assets/LICENCIAS.txt`. Uso personal y no comercial.
