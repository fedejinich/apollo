export const moodCatalog = Object.freeze({
  calm: {
    label: 'Serena',
    color: '#61e6ce',
    description: 'No hay presión relevante.',
    cadenceMs: 5200,
  },
  attentive: {
    label: 'Atenta',
    color: '#5cb8ff',
    description: 'Hay actividad manejable.',
    cadenceMs: 4200,
  },
  curious: {
    label: 'Curiosa',
    color: '#a78bfa',
    description: 'Algo acaba de llegar.',
    cadenceMs: 2800,
  },
  busy: {
    label: 'Ocupada',
    color: '#ffc56d',
    description: 'La carga está creciendo.',
    cadenceMs: 2400,
  },
  saturated: {
    label: 'Saturada',
    color: '#ff7b78',
    description: 'Hay presión elevada o tareas vencidas.',
    cadenceMs: 1800,
  },
  focused: {
    label: 'Concentrada',
    color: '#73a8ff',
    description: 'El modo foco protege el contexto.',
    cadenceMs: 6000,
  },
  celebrating: {
    label: 'Celebrando',
    color: '#8ae08e',
    description: 'Se completó algo importante.',
    cadenceMs: 1600,
  },
  sleeping: {
    label: 'Dormida',
    color: '#809492',
    description: 'Está fuera de horario o sin host.',
    cadenceMs: 8000,
  },
});

const clampInteger = (value, maximum) =>
  Math.min(maximum, Math.max(0, Math.round(Number(value) || 0)));

export function normalizeSignals(input = {}) {
  const meetingValue = Number(input.meetingInMinutes);
  return {
    notifications: clampInteger(input.notifications, 99),
    tasks: clampInteger(input.tasks, 99),
    overdue: clampInteger(input.overdue, 30),
    githubUnread: clampInteger(input.githubUnread, 99),
    meetingInMinutes: Number.isFinite(meetingValue)
      ? Math.min(24 * 60, Math.max(0, Math.round(meetingValue)))
      : null,
    justArrived: input.justArrived === true,
    focus: input.focus === true,
    quiet: input.quiet === true,
    hostConnected: input.hostConnected !== false,
    completedBurst: input.completedBurst === true,
  };
}

export function calculatePressure(signals) {
  const meetingPressure =
    signals.meetingInMinutes !== null && signals.meetingInMinutes <= 15 ? 2 : 0;
  return Number(
    Math.min(
      20,
      signals.notifications * 0.35 +
        signals.tasks * 0.22 +
        signals.overdue * 2.6 +
        signals.githubUnread * 0.45 +
        meetingPressure,
    ).toFixed(2),
  );
}

export function resolvePetScene(input = {}) {
  const signals = normalizeSignals(input);
  const pressure = calculatePressure(signals);

  let mood = 'calm';
  let reason = 'No hay señales que requieran atención.';

  if (signals.quiet || !signals.hostConnected) {
    mood = 'sleeping';
    reason = signals.quiet
      ? 'Horario silencioso activo.'
      : 'El host local está desconectado.';
  } else if (signals.focus) {
    mood = 'focused';
    reason = 'Modo foco activo; las novedades quedan en segundo plano.';
  } else if (signals.completedBurst && pressure < 6) {
    mood = 'celebrating';
    reason = 'Se detectó una reducción significativa del trabajo pendiente.';
  } else if (pressure >= 12 || signals.overdue >= 3) {
    mood = 'saturated';
    reason = 'La presión ponderada es alta o hay varios vencimientos.';
  } else if (pressure >= 6 || signals.overdue > 0) {
    mood = 'busy';
    reason = 'La presión ponderada está por encima del nivel cotidiano.';
  } else if (signals.justArrived) {
    mood = 'curious';
    reason = 'Llegó un evento reciente y la presión base sigue controlada.';
  } else if (pressure > 2) {
    mood = 'attentive';
    reason = 'Hay actividad pendiente, pero todavía es manejable.';
  }

  const catalogEntry = moodCatalog[mood];
  return {
    version: 1,
    mood,
    label: catalogEntry.label,
    color: catalogEntry.color,
    description: catalogEntry.description,
    pressure,
    intensity: Number(Math.min(1, pressure / 14).toFixed(2)),
    cadenceMs: catalogEntry.cadenceMs,
    reason,
    signals,
  };
}

export function encodePetScene(scene) {
  return JSON.stringify({
    v: scene.version,
    mood: scene.mood,
    color: scene.color,
    intensity: scene.intensity,
    cadenceMs: scene.cadenceMs,
  });
}
