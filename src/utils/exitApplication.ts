import {BackHandler, NativeModules} from 'react-native';

type ExitCapableModule = {
  exitApplication?: () => void;
};

const {DocumentStorage} = NativeModules as {
  DocumentStorage: ExitCapableModule;
};

export function exitApplication(): void {
  if (DocumentStorage?.exitApplication) {
    DocumentStorage.exitApplication();
    return;
  }

  BackHandler.exitApp();
}
