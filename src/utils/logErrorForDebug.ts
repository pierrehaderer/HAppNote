export function logErrorForDebug(context: string, error: unknown): void {
  if (!__DEV__) {
    return;
  }

  if (error instanceof Error) {
    console.error(`[HAppNote][${context}]`, error.message, error);
    return;
  }

  console.error(`[HAppNote][${context}]`, error);
}
