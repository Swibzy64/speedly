export type ThemeMode = 'dark' | 'light' | 'system';
export type SpeedUnit = 'Mbps' | 'Gbps' | 'MB/s';

export interface UserSettings {
  theme: ThemeMode;
  speedUnit: SpeedUnit;
  autoSelectServer: boolean;
  preferredServerId: string | null;
  saveHistoryLocally: boolean;
  includeIspInHistory: boolean;
  enableAnimations: boolean;
  testDurationSeconds: 8 | 12 | 16;
  parallelStreams: 2 | 4 | 6;
  subscribedDownloadMbps: number | null;
  subscribedUploadMbps: number | null;
}
