import appJson from '../../app.json';

type AppConfig = {
  displayName: string;
  version?: string;
  author?: string;
};

const config = appJson as AppConfig;

export const APP_DISPLAY_NAME = config.displayName;
export const APP_AUTHOR = config.author ?? '';
export const APP_VERSION = config.version ?? '0.0.0';
