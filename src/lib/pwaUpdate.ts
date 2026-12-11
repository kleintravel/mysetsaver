/**
 * Silently checks for a newer Service Worker deployment and reloads once
 * when a new worker takes control (never on first-ever install).
 */
export function setupAutoReloadOnUpdate(): () => void {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return () => {};
  }

  const hadController = Boolean(navigator.serviceWorker.controller);
  let reloading = false;

  const onControllerChange = () => {
    if (!hadController || reloading) return;
    reloading = true;
    window.location.reload();
  };

  navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
  return () => {
    navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
  };
}

export async function checkForAppUpdate(): Promise<void> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator) || !navigator.onLine) {
    return;
  }
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    await reg?.update();
  } catch {
    // Fail silently offline or behind a ship Wi-Fi captive portal
  }
}
