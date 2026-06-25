/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(() => Promise.resolve(null)),
  setItem: jest.fn(() => Promise.resolve()),
}));

jest.mock('../src/storage/documentStorage', () => ({
  saveDocument: jest.fn((_content: string, fileName: string) =>
    Promise.resolve(`Documents/HAppNotes/${fileName}`),
  ),
  loadLastEditingSession: jest.fn(() =>
    Promise.resolve({fileName: '_default.txt', content: ''}),
  ),
}));

jest.mock('../src/storage/storagePathSettings', () => ({
  loadStorageBasePath: jest.fn(() => Promise.resolve('Documents')),
  changeStorageBasePath: jest.fn(() => Promise.resolve('Documents/HAppNotes')),
  getCachedStorageBasePath: jest.fn(() => 'Documents'),
  buildRelativeFilePath: jest.fn(
    (fileName: string) => `Documents/HAppNotes/${fileName}`,
  ),
}));

test('renders correctly', async () => {
  await ReactTestRenderer.act(async () => {
    ReactTestRenderer.create(<App />);
    await Promise.resolve();
  });
});
