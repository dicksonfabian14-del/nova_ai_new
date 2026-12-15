import { createNovaApp } from './server/app.ts';

const PORT = Number(process.env.PORT) || 3000;

async function start() {
  const { app, attachFrontendMiddleware } = createNovaApp({ enableVite: true });
  await attachFrontendMiddleware();

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NOVA AI OS server running on http://0.0.0.0:${PORT}`);
  });
}

start();
