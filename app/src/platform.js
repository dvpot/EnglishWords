export function initializeTelegram(webApp) {
  if (!webApp) return null;
  webApp.ready?.();
  const user = webApp.initDataUnsafe?.user;
  return user?.first_name?.trim() || user?.username?.trim() || null;
}
