import indexHtml from './index.html';

const server = Bun.serve({
  hostname: '127.0.0.1',
  port: Number(Bun.env.PET_SIMULATOR_PORT ?? 4173),
  routes: {
    '/': indexHtml,
  },
  development: true,
});

console.log(`Local Pet simulator: ${server.url}`);
