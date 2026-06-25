import {InteractionManager} from 'react-native';

/** Cède le contrôle au thread JS pour laisser passer les interactions utilisateur. */
export function yieldToBackground(): Promise<void> {
  return new Promise(resolve => setImmediate(resolve));
}

/** Exécute une tâche après les animations/interactions, hors du chemin critique de la saisie. */
export function runInBackground(task: () => void | Promise<void>): void {
  InteractionManager.runAfterInteractions(() => {
    void (async () => {
      await yieldToBackground();
      await task();
    })();
  });
}
