import { Capacitor } from '@capacitor/core';

export const isNative = Capacitor.isNativePlatform();

/** Save a backup file: the Android share sheet in the app, a download in the browser. */
export async function exportFile(filename: string, text: string): Promise<void> {
  if (isNative) {
    const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem');
    const { Share } = await import('@capacitor/share');
    const { uri } = await Filesystem.writeFile({
      path: filename,
      data: text,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    await Share.share({ title: 'Debt to Credit backup', files: [uri] });
    return;
  }
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Run `handler` when the Android back button is pressed. Returns an unsubscribe function. */
export function onBackButton(handler: () => void): () => void {
  if (!isNative) return () => {};
  let remove: (() => void) | undefined;
  let cancelled = false;
  import('@capacitor/app').then(({ App }) =>
    App.addListener('backButton', handler).then((h) => {
      if (cancelled) h.remove();
      else remove = () => h.remove();
    }),
  );
  return () => {
    cancelled = true;
    remove?.();
  };
}

export async function exitApp(): Promise<void> {
  if (!isNative) return;
  const { App } = await import('@capacitor/app');
  await App.exitApp();
}
