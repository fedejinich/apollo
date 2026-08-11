import { encodePetScene, resolvePetScene } from '../state-engine.js';

const form = document.querySelector('#signalForm');
const screen = document.querySelector('#petScreen');
const defaultValues = {
  notifications: '3',
  tasks: '5',
  overdue: '0',
  githubUnread: '2',
  meetingInMinutes: '60',
  hostConnected: true,
};
let currentScene;

function readSignals() {
  const data = new FormData(form);
  return {
    notifications: data.get('notifications'),
    tasks: data.get('tasks'),
    overdue: data.get('overdue'),
    githubUnread: data.get('githubUnread'),
    meetingInMinutes: data.get('meetingInMinutes'),
    justArrived: data.get('justArrived') === 'on',
    focus: data.get('focus') === 'on',
    completedBurst: data.get('completedBurst') === 'on',
    quiet: data.get('quiet') === 'on',
    hostConnected: data.get('hostConnected') === 'on',
  };
}

function updateOutput(name, suffix = '') {
  const input = form.elements.namedItem(name);
  document.querySelector(`#${name}Output`).textContent = `${input.value}${suffix}`;
}

function render() {
  updateOutput('notifications');
  updateOutput('tasks');
  updateOutput('overdue');
  updateOutput('githubUnread');
  updateOutput('meetingInMinutes', ' min');

  const scene = resolvePetScene(readSignals());
  currentScene = scene;
  screen.dataset.mood = scene.mood;
  screen.style.setProperty('--mood', scene.color);
  screen.style.setProperty('--cadence', `${scene.cadenceMs}ms`);
  screen.style.setProperty('--intensity', scene.intensity);
  screen.setAttribute('aria-label', `Mascota ${scene.label.toLowerCase()}`);

  document.documentElement.style.setProperty('--mood', scene.color);
  document.querySelector('#moodLabel').textContent = scene.label;
  document.querySelector('#moodDescription').textContent = scene.description;
  document.querySelector('#moodSwatch').style.background = scene.color;
  document.querySelector('#pressureValue').textContent = scene.pressure.toFixed(2);
  document.querySelector('#intensityValue').textContent = scene.intensity.toFixed(2);
  document.querySelector('#cadenceValue').textContent = `${scene.cadenceMs} ms`;
  document.querySelector('#reasonText').textContent = scene.reason;
  document.querySelector('#payloadText').textContent = encodePetScene(scene);
}

function reset() {
  for (const element of form.elements) {
    if (!(element instanceof HTMLInputElement)) continue;
    if (element.type === 'range')
      element.value = defaultValues[element.name] ?? element.min;
    if (element.type === 'checkbox')
      element.checked = defaultValues[element.name] === true;
  }
  render();
}

form.addEventListener('input', render);
document.querySelector('#resetButton').addEventListener('click', reset);
document.querySelector('#copyButton').addEventListener('click', async (event) => {
  const button = event.currentTarget;
  try {
    await navigator.clipboard.writeText(
      document.querySelector('#payloadText').textContent,
    );
    button.textContent = 'Copiado';
  } catch {
    button.textContent = 'No se pudo copiar';
  }
  window.setTimeout(() => {
    button.textContent = 'Copiar';
  }, 1400);
});

document.querySelector('#sendButton').addEventListener('click', async (event) => {
  const button = event.currentTarget;
  const status = document.querySelector('#deviceStatus');
  button.disabled = true;
  button.textContent = 'Conectando…';
  status.dataset.state = '';
  status.textContent =
    'La pantalla se reinicia al abrir USB; puede tardar unos segundos.';
  try {
    const response = await fetch('/api/device/scene', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: encodePetScene(currentScene),
    });
    const result = await response.json();
    if (!response.ok || result.ok !== true) {
      throw new Error(result.error || 'La pantalla no respondió.');
    }
    status.dataset.state = 'success';
    status.textContent = `Pantalla actualizada: ${currentScene.label}.`;
  } catch (error) {
    status.dataset.state = 'error';
    status.textContent =
      error instanceof Error ? error.message : 'No se pudo actualizar.';
  } finally {
    button.disabled = false;
    button.textContent = 'Enviar esta escena a la pantalla';
  }
});

render();
