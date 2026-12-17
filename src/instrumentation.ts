export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || !process.env.VAPID_PRIVATE_KEY)
    return;
  const { reminders } = await import("./app/(public)/comunidad/push");
  const state = globalThis as typeof globalThis & {
    communityTimer?: NodeJS.Timeout;
  };
  state.communityTimer ??= setInterval(
    () =>
      void reminders().catch(() =>
        console.warn("No se pudo comprobar el horario de Comunidad"),
      ),
    60000,
  );
  state.communityTimer.unref();
}
