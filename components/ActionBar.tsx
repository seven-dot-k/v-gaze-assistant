'use client';

import { useEffect, useRef } from 'react';
import {
  Crosshair,
  Eye,
  EyeOff,
  Mic,
  MicOff,
  RefreshCw,
  Video,
  VideoOff,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useGaze } from './GazeProvider';
import { useSpeechRecognition } from '@/lib/speech/use-speech-recognition';
import { usePromptInputController } from '@/components/ai-elements/prompt-input';
import { PrivacyNotice } from './PrivacyNotice';

type Props = {
  onRestart: () => void;
};

export function ActionBar({ onRestart }: Props) {
  const {
    enabled,
    setEnabled,
    debugVisible,
    setDebugVisible,
    trackerState,
    calibrated,
    requestRecalibrate,
  } = useGaze();
  const speech = useSpeechRecognition();
  const controller = usePromptInputController();

  // Hold controller in a ref so user keystrokes (which mutate controller's
  // textInput value and break referential equality) don't re-fire the effect
  // and clobber what the user just typed.
  const controllerRef = useRef(controller);
  useEffect(() => {
    controllerRef.current = controller;
  });

  // Pipe transcript into the chat textarea while listening.
  useEffect(() => {
    if (!speech.listening) return;
    controllerRef.current.textInput.setInput(speech.transcript);
  }, [speech.listening, speech.transcript]);

  const canRecalibrate = trackerState === 'running' && calibrated && enabled;
  const debugDisabled = !enabled || trackerState !== 'running';

  const toggleMic = () => {
    if (speech.listening) speech.stop();
    else speech.start();
  };

  return (
    <div className="fixed top-3 left-1/2 z-40 -translate-x-1/2">
      <div className="relative flex items-center gap-1 rounded-full border bg-background/95 px-2 py-1 shadow">
        <div className="pointer-events-none absolute left-full top-1/2 ml-2 -translate-y-1/2">
          <PrivacyNotice />
        </div>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant={enabled ? 'default' : 'ghost'}
              size="icon"
              onClick={() => setEnabled(!enabled)}
              aria-label={enabled ? 'Disable eye gaze' : 'Enable eye gaze'}
              aria-pressed={enabled}
            >
              {enabled ? <Eye size={16} /> : <EyeOff size={16} />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{enabled ? 'Gaze: on' : 'Gaze: off'}</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <span tabIndex={canRecalibrate ? -1 : 0}>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => requestRecalibrate()}
                disabled={!canRecalibrate}
                aria-label="Recalibrate eye gaze"
              >
                <Crosshair size={16} />
              </Button>
            </span>
          </TooltipTrigger>
          <TooltipContent>
            {canRecalibrate ? 'Recalibrate' : 'Recalibrate (gaze must be running)'}
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <span tabIndex={debugDisabled ? 0 : -1}>
              <Button
                type="button"
                variant={debugVisible ? 'default' : 'ghost'}
                size="icon"
                onClick={() => setDebugVisible(!debugVisible)}
                disabled={debugDisabled}
                aria-label={
                  debugVisible ? 'Hide gaze debug overlay' : 'Show gaze debug overlay'
                }
                aria-pressed={debugVisible}
              >
                {debugVisible ? <Video size={16} /> : <VideoOff size={16} />}
              </Button>
            </span>
          </TooltipTrigger>
          <TooltipContent>
            {debugDisabled
              ? 'Gaze debug (gaze must be running)'
              : debugVisible
                ? 'Hide gaze debug'
                : 'Show gaze debug'}
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <span tabIndex={speech.supported ? -1 : 0}>
              <Button
                type="button"
                variant={speech.listening ? 'default' : 'ghost'}
                size="icon"
                onClick={toggleMic}
                disabled={!speech.supported}
                aria-label={speech.listening ? 'Stop microphone' : 'Start microphone'}
                aria-pressed={speech.listening}
              >
                {speech.listening ? <Mic size={16} /> : <MicOff size={16} />}
              </Button>
            </span>
          </TooltipTrigger>
          <TooltipContent>
            {speech.supported
              ? speech.listening
                ? 'Stop dictation'
                : 'Start open-mic dictation'
              : 'Speech recognition not supported in this browser'}
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onRestart}
              aria-label="Restart chat session"
            >
              <RefreshCw size={16} />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Restart chat</TooltipContent>
        </Tooltip>
      </div>
    </div>
  );
}
