import { defineConfig, type Plugin } from 'vite';
/* Gera um script comum (não módulo), para o jogo abrir em qualquer hospedagem simples. */
const scriptComum: Plugin = { name: 'script-comum', enforce: 'post', transformIndexHtml: h => h.replace(/<script type="module" crossorigin/g, '<script defer').replace(/ crossorigin/g, '') };
export default defineConfig({ base: './', plugins: [scriptComum], build: { target: 'es2020', modulePreload: false, chunkSizeWarningLimit: 1500, rollupOptions: { output: { format: 'iife' } } } });
