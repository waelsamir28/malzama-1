/** جسر Electron المعرّف في electron/preload.cjs (contextBridge). */
interface Window {
  malzama?: {
    isElectron?: boolean;
    getPrinters?: () => Promise<
      { name: string; displayName: string; isDefault: boolean; status: number }[]
    >;
    pickFolder?: () => Promise<string | null>;
  };
}
