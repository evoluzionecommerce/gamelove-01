import { defineConfig } from 'vite';

// Percorsi relativi: il gioco funziona sia in locale sia pubblicato in una
// sottocartella (es. https://projectevoluzione.github.io/gamelove-01/).
export default defineConfig({
  base: './',
});
