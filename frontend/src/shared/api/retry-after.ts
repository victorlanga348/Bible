export function readRetryAfter(response: Response): number | undefined {
  if (response.status !== 429 && response.status !== 503) return undefined;
  const value = response.headers.get('Retry-After');
  if (!value || !/^\d+$/.test(value)) return undefined;
  const seconds = Number(value);
  return Number.isSafeInteger(seconds) && seconds > 0 && seconds <= 86400 ? seconds : undefined;
}

export function recoveryMessage(message: string, seconds?: number): string {
  return seconds === undefined ? message : `${message} Aguarda ${seconds} segundo${seconds === 1 ? '' : 's'} antes de tentar novamente.`;
}
