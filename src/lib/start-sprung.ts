// Merkt sich für den laufenden App-Start, ob der Player schon offen war.
// Damit springt die App nur einmal automatisch zum zuletzt gehörten Buch.
// Wird der Player zum Beispiel über eine Benachrichtigung geöffnet, springt die Bibliothek nicht noch einmal.
let playerWarOffen = false;

export function merkePlayerOffen(): void {
  playerWarOffen = true;
}

export function sollBeimStartSpringen(): boolean {
  return !playerWarOffen;
}
