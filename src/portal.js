import { LOCALE_KEY, resolveLocale } from './i18n.js';

// A slow or blocked portal SDK must never prevent the game from loading.
export function connectCrazyGames(setLocale) {
  let controller, active = false, reported = false;
  const sync = () => {
    if (!controller || reported === active) return;
    try {
      if (active) controller.gameplayStart();
      else controller.gameplayStop();
      reported = active;
    } catch {
      controller = null;
    }
  };
  const script = document.createElement('script');
  script.src = 'https://sdk.crazygames.com/crazygames-sdk-v3.js';
  script.async = true;
  script.onload = async () => {
    try {
      const sdk = window.CrazyGames.SDK;
      await sdk.init();
      if (!['crazygames','local'].includes(sdk.environment)) return;
      controller = sdk.game;
      sync();
      if (!localStorage.getItem(LOCALE_KEY)) {
        setLocale(resolveLocale(null, [sdk.user.systemInfo?.locale || 'en']));
      }
    } catch { /* SDK or storage unavailable in this embed. */ }
  };
  document.head.append(script);
  function update(value) {
    if (active === value) return;
    active = value;
    sync();
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) update(false); });
  window.addEventListener('pagehide', () => update(false));
  return update;
}
