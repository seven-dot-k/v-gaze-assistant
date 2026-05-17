export type GazeData = { x: number; y: number };

export type WebGazerAPI = {
  setGazeListener: (cb: (data: GazeData | null, ts: number) => void) => WebGazerAPI;
  setRegression: (kind: 'ridge' | 'linear') => WebGazerAPI;
  showVideoPreview: (show: boolean) => WebGazerAPI;
  showVideo: (show: boolean) => WebGazerAPI;
  showPredictionPoints: (show: boolean) => WebGazerAPI;
  showFaceOverlay: (show: boolean) => WebGazerAPI;
  showFaceFeedbackBox: (show: boolean) => WebGazerAPI;
  saveDataAcrossSessions: (save: boolean) => WebGazerAPI;
  begin: () => Promise<void>;
  end: () => void;
  pause: () => void;
  resume: () => void;
  recordScreenPosition: (x: number, y: number, eventType?: string) => void;
  clearData: () => void;
  params: {
    storingPoints?: boolean;
    applyKalmanFilter?: boolean;
    [key: string]: unknown;
  };
};

declare global {
  interface Window {
    webgazer?: WebGazerAPI;
    __glassStartWebGazer?: () => Promise<void>;
  }
}
