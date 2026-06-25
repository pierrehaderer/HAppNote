export const ErrorCode = {
  nativeModuleMissing: 'error.nativeModuleMissing',
} as const;

/** Codes d'erreur affichés à l'utilisateur comme « erreur technique » (détail dans les logs debug). */
export const TECHNICAL_ERROR_CODES = new Set<string>([
  ErrorCode.nativeModuleMissing,
]);
