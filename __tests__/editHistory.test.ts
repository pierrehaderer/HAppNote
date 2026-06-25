import {
  canRedoEditHistory,
  canUndoEditHistory,
  commitEditHistoryEntry,
  createEditHistory,
  isEditHistoryValidForContent,
  redoEditHistory,
  undoEditHistory,
} from '../src/storage/editHistory';

describe('editHistory', () => {
  it('crée un historique initial', () => {
    expect(createEditHistory('hello')).toEqual({
      entries: ['hello'],
      index: 0,
    });
  });

  it('valide un historique cohérent avec le contenu courant', () => {
    const state = {entries: ['a', 'ab', 'abc'], index: 2};
    expect(isEditHistoryValidForContent(state, 'abc')).toBe(true);
    expect(isEditHistoryValidForContent(state, 'ab')).toBe(false);
  });

  it('ajoute une entrée et efface le futur', () => {
    let state = createEditHistory('');
    state = commitEditHistoryEntry(state, 'a');
    state = commitEditHistoryEntry(state, 'ab');
    const undone = undoEditHistory(state);
    expect(undone?.text).toBe('a');

    state = undone!.state;
    state = commitEditHistoryEntry(state, 'ax');
    expect(state).toEqual({entries: ['', 'a', 'ax'], index: 2});
  });

  it('gère undo et redo', () => {
    let state = createEditHistory('');
    state = commitEditHistoryEntry(state, 'one');
    state = commitEditHistoryEntry(state, 'two');

    const undo1 = undoEditHistory(state);
    expect(undo1?.text).toBe('one');

    const redo1 = redoEditHistory(undo1!.state);
    expect(redo1?.text).toBe('two');
  });

  it('détecte undo possible sur texte non engagé', () => {
    const state = {entries: ['saved'], index: 0};
    expect(canUndoEditHistory(state, 'typing…')).toBe(true);
    expect(canUndoEditHistory(state, 'saved')).toBe(false);
    expect(canRedoEditHistory(state)).toBe(false);
  });
});
