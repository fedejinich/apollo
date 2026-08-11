import { fileURLToPath } from 'node:url';

import indexHtml from './index.html';

const senderPath = fileURLToPath(new URL('../firmware/send_scene.py', import.meta.url));
const moodNameSet = new Set([
  'calm',
  'attentive',
  'curious',
  'busy',
  'saturated',
  'focused',
  'celebrating',
  'sleeping',
]);

function parseScene(input: unknown): {
  readonly v: 1;
  readonly mood: string;
  readonly color: string;
  readonly intensity: number;
  readonly cadenceMs: number;
} {
  if (typeof input !== 'object' || input === null) throw new Error('Escena inválida.');
  const scene = input as Record<string, unknown>;
  if (scene.v !== 1) throw new Error('Versión de escena no soportada.');
  if (typeof scene.mood !== 'string' || !moodNameSet.has(scene.mood)) {
    throw new Error('Mood desconocido.');
  }
  if (typeof scene.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(scene.color)) {
    throw new Error('Color inválido.');
  }
  if (typeof scene.intensity !== 'number' || scene.intensity < 0 || scene.intensity > 1) {
    throw new Error('Intensidad fuera de rango.');
  }
  if (
    typeof scene.cadenceMs !== 'number' ||
    scene.cadenceMs < 1000 ||
    scene.cadenceMs > 10_000
  ) {
    throw new Error('Cadencia fuera de rango.');
  }
  return {
    v: 1,
    mood: scene.mood,
    color: scene.color,
    intensity: scene.intensity,
    cadenceMs: Math.round(scene.cadenceMs),
  };
}

async function sendSceneToDevice(request: Request): Promise<Response> {
  try {
    const scene = parseScene(await request.json());
    const child = Bun.spawn(['uv', 'run', senderPath, JSON.stringify(scene)], {
      stdout: 'pipe',
      stderr: 'pipe',
      env: Bun.env,
    });
    const [exitCode, standardOutput, standardError] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ]);
    if (exitCode !== 0) {
      return Response.json(
        { ok: false, error: standardError.trim() || 'La pantalla no respondió.' },
        { status: 502 },
      );
    }
    return Response.json({ ok: true, response: standardOutput.trim() });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : 'Escena inválida.' },
      { status: 400 },
    );
  }
}

const server = Bun.serve({
  hostname: '127.0.0.1',
  port: Number(Bun.env.PET_SIMULATOR_PORT ?? 4173),
  routes: {
    '/': indexHtml,
    '/api/device/scene': {
      POST: sendSceneToDevice,
    },
  },
  development: true,
});

console.log(`Local Pet simulator: ${server.url}`);
