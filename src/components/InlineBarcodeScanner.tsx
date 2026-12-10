import { useCallback, useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader } from '@zxing/browser';
import { DecodeHintType } from '@zxing/library';
import {
  Camera,
  CameraOff,
  CheckCircle2,
  Flashlight,
  Play,
  RefreshCw,
  Video,
  VideoOff,
} from 'lucide-react';
import { StocktakingStrings } from '../data/stocktakingStrings';

interface InlineBarcodeScannerProps {
  isActive: boolean;
  onToggleActive: () => void;
  strings: StocktakingStrings['camera'];
  lastScannedFeedback: string | null;
  onScan: (barcode: string) => void;
}

const CAMERA_ATTEMPT_TIMEOUT_MS = 2500;
const OVERALL_STARTUP_WATCHDOG_MS = 8000;

interface NativeBarcodeDetectorLike {
  detect(source: CanvasImageSource): Promise<Array<{ rawValue?: string }>>;
}

interface NativeBarcodeDetectorConstructor {
  new (options?: { formats?: string[] }): NativeBarcodeDetectorLike;
}

class CameraTimeoutError extends Error {
  constructor() {
    super('Camera startup timed out');
    this.name = 'CameraTimeoutError';
  }
}

function getUserMediaWithTimeout(
  constraints: MediaStreamConstraints,
  timeoutMs: number
): Promise<MediaStream> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new CameraTimeoutError());
    }, timeoutMs);

    navigator.mediaDevices
      .getUserMedia(constraints)
      .then((stream) => {
        window.clearTimeout(timer);
        if (settled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        settled = true;
        resolve(stream);
      })
      .catch((err) => {
        window.clearTimeout(timer);
        if (settled) return;
        settled = true;
        reject(err);
      });
  });
}

async function openCameraStream(selectedDeviceId?: string): Promise<MediaStream> {
  const attempts: MediaStreamConstraints[] = selectedDeviceId
    ? [
        {
          video: { deviceId: { exact: selectedDeviceId } },
          audio: false,
        },
        {
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        },
        {
          video: true,
          audio: false,
        },
      ]
    : [
        {
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        },
        {
          video: { facingMode: 'environment' },
          audio: false,
        },
        {
          video: true,
          audio: false,
        },
      ];

  let lastError: unknown = null;
  for (const constraints of attempts) {
    try {
      return await getUserMediaWithTimeout(constraints, CAMERA_ATTEMPT_TIMEOUT_MS);
    } catch (err) {
      lastError = err;
      const name = err instanceof Error ? err.name : '';
      if (
        name === 'NotAllowedError' ||
        name === 'PermissionDeniedError' ||
        name === 'SecurityError'
      ) {
        throw err;
      }
    }
  }

  throw lastError ?? new Error('Unable to open camera stream');
}

function waitForVideoReady(videoEl: HTMLVideoElement, timeoutMs: number): Promise<void> {
  if (videoEl.readyState >= 1 && videoEl.videoWidth > 0) {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      videoEl.removeEventListener('loadedmetadata', onReady);
      videoEl.removeEventListener('loadeddata', onReady);
      videoEl.removeEventListener('canplay', onReady);
      videoEl.removeEventListener('playing', onReady);
      resolve();
    };
    const onReady = () => {
      if (videoEl.videoWidth > 0 || videoEl.readyState >= 2) {
        finish();
      }
    };
    const timer = window.setTimeout(finish, timeoutMs);
    videoEl.addEventListener('loadedmetadata', onReady);
    videoEl.addEventListener('loadeddata', onReady);
    videoEl.addEventListener('canplay', onReady);
    videoEl.addEventListener('playing', onReady);
  });
}

function createNativeBarcodeDetector(): NativeBarcodeDetectorLike | null {
  try {
    const DetectorCtor = (
      window as unknown as { BarcodeDetector?: NativeBarcodeDetectorConstructor }
    ).BarcodeDetector;
    if (!DetectorCtor) return null;
    return new DetectorCtor({
      formats: [
        'ean_13',
        'ean_8',
        'upc_a',
        'upc_e',
        'code_128',
        'code_39',
        'code_93',
        'itf',
        'codabar',
        'data_matrix',
        'qr_code',
      ],
    });
  } catch {
    return null;
  }
}

export function InlineBarcodeScanner({
  isActive,
  onToggleActive,
  strings,
  lastScannedFeedback,
  onScan,
}: InlineBarcodeScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const gestureStreamPromiseRef = useRef<{
    promise: Promise<MediaStream>;
    deviceId: string | undefined;
  } | null>(null);
  const lastScanRef = useRef<{ code: string; time: number }>({ code: '', time: 0 });
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  const [isStarting, setIsStarting] = useState(false);
  const [needsTapToPlay, setNeedsTapToPlay] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | undefined>(undefined);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [scanPulse, setScanPulse] = useState(false);
  const [retryNonce, setRetryNonce] = useState(0);

  const stopActiveStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    const videoEl = videoRef.current;
    if (videoEl) {
      if (videoEl.srcObject) {
        const currentStream = videoEl.srcObject as MediaStream;
        currentStream.getTracks().forEach((track) => track.stop());
        videoEl.srcObject = null;
      }
    }
  }, []);

  const primeStreamFromGesture = (deviceIdOverride?: string) => {
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      return;
    }
    stopActiveStream();
    const targetDeviceId = deviceIdOverride ?? selectedDeviceId;
    const promise = openCameraStream(targetDeviceId);
    // Attach no-op catch to prevent unhandled rejection if user cancels quickly
    promise.catch(() => {});
    gestureStreamPromiseRef.current = {
      promise,
      deviceId: targetDeviceId,
    };
  };

  useEffect(() => {
    if (!isActive) {
      if (gestureStreamPromiseRef.current) {
        const pending = gestureStreamPromiseRef.current.promise;
        gestureStreamPromiseRef.current = null;
        pending
          .then((stream) => stream.getTracks().forEach((track) => track.stop()))
          .catch(() => {});
      }
      stopActiveStream();
      setIsStarting(false);
      setNeedsTapToPlay(false);
      setTorchOn(false);
      setTorchSupported(false);
      setErrorMessage(null);
      return;
    }

    let cancelled = false;
    let scanTimer: number | null = null;
    let watchdogTimer: number | null = null;
    let captureCanvas: HTMLCanvasElement | null = null;
    let captureCtx: CanvasRenderingContext2D | null = null;

    const cleanupLocal = () => {
      cancelled = true;
      if (scanTimer !== null) {
        window.clearTimeout(scanTimer);
        scanTimer = null;
      }
      if (watchdogTimer !== null) {
        window.clearTimeout(watchdogTimer);
        watchdogTimer = null;
      }
      captureCtx = null;
      captureCanvas = null;
      stopActiveStream();
    };

    const startScanner = async () => {
      setIsStarting(true);
      setNeedsTapToPlay(false);
      setErrorMessage(null);
      setTorchOn(false);
      setTorchSupported(false);

      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        setIsStarting(false);
        setErrorMessage(strings.notSupportedError);
        return;
      }

      // Hard watchdog guarantees the UI can NEVER remain stuck on "Starting rear camera..."
      watchdogTimer = window.setTimeout(() => {
        if (cancelled) return;
        setIsStarting(false);
        if (!streamRef.current) {
          cancelled = true;
          setErrorMessage(strings.timeoutError);
        } else if (videoRef.current?.paused) {
          setNeedsTapToPlay(true);
        }
      }, OVERALL_STARTUP_WATCHDOG_MS);

      try {
        let stream: MediaStream;
        const pendingGesture = gestureStreamPromiseRef.current;
        if (pendingGesture && pendingGesture.deviceId === selectedDeviceId) {
          gestureStreamPromiseRef.current = null;
          stream = await pendingGesture.promise;
        } else {
          gestureStreamPromiseRef.current = null;
          stopActiveStream();
          stream = await openCameraStream(selectedDeviceId);
        }

        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        const videoEl = videoRef.current;
        if (!videoEl) {
          stream.getTracks().forEach((track) => track.stop());
          if (watchdogTimer !== null) {
            window.clearTimeout(watchdogTimer);
            watchdogTimer = null;
          }
          setIsStarting(false);
          setErrorMessage(strings.notSupportedError);
          return;
        }

        streamRef.current = stream;

        // Enforce muted/inline attributes before attaching srcObject
        videoEl.muted = true;
        videoEl.defaultMuted = true;
        videoEl.playsInline = true;
        videoEl.autoplay = true;
        videoEl.setAttribute('muted', '');
        videoEl.setAttribute('playsinline', '');
        videoEl.setAttribute('webkit-playsinline', '');
        videoEl.setAttribute('autoplay', '');
        videoEl.srcObject = stream;

        let playRejected = false;
        try {
          await videoEl.play();
        } catch (playErr) {
          if (cancelled) return;
          const name = playErr instanceof Error ? playErr.name : '';
          if (name === 'NotAllowedError') {
            playRejected = true;
            setNeedsTapToPlay(true);
          }
        }

        if (!playRejected) {
          await waitForVideoReady(videoEl, 700);
        }

        if (cancelled) {
          stopActiveStream();
          return;
        }

        if (watchdogTimer !== null) {
          window.clearTimeout(watchdogTimer);
          watchdogTimer = null;
        }
        setIsStarting(false);

        if (videoEl.paused && videoEl.readyState < 2) {
          setNeedsTapToPlay(true);
        }

        const videoTrack = stream.getVideoTracks()[0];
        if (videoTrack && typeof videoTrack.getCapabilities === 'function') {
          try {
            const caps = videoTrack.getCapabilities() as MediaTrackCapabilities & {
              torch?: boolean;
            };
            if (caps && caps.torch) {
              setTorchSupported(true);
            }
          } catch {
            // Torch capabilities unsupported
          }
        }

        if (navigator.mediaDevices.enumerateDevices) {
          navigator.mediaDevices
            .enumerateDevices()
            .then((allDevices) => {
              if (cancelled) return;
              setDevices(allDevices.filter((d) => d.kind === 'videoinput'));
            })
            .catch(() => {
              // Ignore device listing errors
            });
        }

        const nativeDetector = createNativeBarcodeDetector();
        const hints = new Map<DecodeHintType, unknown>();
        hints.set(DecodeHintType.TRY_HARDER, true);
        const reader = new BrowserMultiFormatReader(hints);

        captureCanvas = document.createElement('canvas');
        captureCtx =
          captureCanvas.getContext('2d', { willReadFrequently: true }) ||
          captureCanvas.getContext('2d');

        const handleDecoded = (rawCode: string): boolean => {
          const code = rawCode.trim();
          if (!code) return false;
          const now = Date.now();
          if (
            lastScanRef.current.code !== code ||
            now - lastScanRef.current.time >= 1500
          ) {
            lastScanRef.current = { code, time: now };
            setScanPulse(true);
            window.setTimeout(() => setScanPulse(false), 320);
            onScanRef.current(code);
          }
          return true;
        };

        const scanFrame = async () => {
          if (cancelled) return;

          const activeVideo = videoRef.current;
          if (
            !activeVideo ||
            !captureCanvas ||
            !captureCtx ||
            activeVideo.readyState < 2 ||
            activeVideo.videoWidth === 0 ||
            activeVideo.videoHeight === 0 ||
            activeVideo.paused
          ) {
            scanTimer = window.setTimeout(scanFrame, 200);
            return;
          }

          // Downscale large camera frames so canvas decoding stays responsive on mobile CPUs
          const maxDim = 800;
          const scale =
            activeVideo.videoWidth > maxDim
              ? maxDim / activeVideo.videoWidth
              : 1;
          const targetWidth = Math.max(1, Math.round(activeVideo.videoWidth * scale));
          const targetHeight = Math.max(1, Math.round(activeVideo.videoHeight * scale));

          if (
            captureCanvas.width !== targetWidth ||
            captureCanvas.height !== targetHeight
          ) {
            captureCanvas.width = targetWidth;
            captureCanvas.height = targetHeight;
          }

          let nextDelay = 170;
          try {
            captureCtx.drawImage(
              activeVideo,
              0,
              0,
              captureCanvas.width,
              captureCanvas.height
            );

            let detected = false;
            if (nativeDetector) {
              try {
                const barcodes = await nativeDetector.detect(captureCanvas);
                if (cancelled) return;
                const firstVal = barcodes.find((b) => Boolean(b.rawValue))?.rawValue;
                if (firstVal && handleDecoded(firstVal)) {
                  detected = true;
                  nextDelay = 650;
                }
              } catch {
                // Fall back to ZXing below
              }
            }

            if (!detected && !cancelled) {
              const result = reader.decodeFromCanvas(captureCanvas);
              if (handleDecoded(result.getText())) {
                nextDelay = 650;
              }
            }
          } catch {
            // No barcode found in current frame; keep scanning
          }

          if (!cancelled) {
            scanTimer = window.setTimeout(scanFrame, nextDelay);
          }
        };

        scanTimer = window.setTimeout(scanFrame, 120);
      } catch (err) {
        if (cancelled) return;
        if (watchdogTimer !== null) {
          window.clearTimeout(watchdogTimer);
          watchdogTimer = null;
        }
        stopActiveStream();
        setIsStarting(false);
        const name = err instanceof Error ? err.name : '';
        if (name === 'CameraTimeoutError') {
          setErrorMessage(strings.timeoutError);
        } else if (
          name === 'NotAllowedError' ||
          name === 'PermissionDeniedError' ||
          name === 'SecurityError'
        ) {
          setErrorMessage(strings.permissionError);
        } else {
          setErrorMessage(strings.notSupportedError);
        }
      }
    };

    startScanner();

    return cleanupLocal;
  }, [
    isActive,
    selectedDeviceId,
    retryNonce,
    stopActiveStream,
    strings.notSupportedError,
    strings.permissionError,
    strings.timeoutError,
  ]);

  const handleToggleButtonClick = () => {
    if (!isActive) {
      primeStreamFromGesture();
    }
    onToggleActive();
  };

  const handleRetryButtonClick = () => {
    primeStreamFromGesture();
    setRetryNonce((n) => n + 1);
  };

  const handleToggleTorch = async () => {
    const stream = streamRef.current;
    const videoTrack = stream?.getVideoTracks()[0];
    if (!isActive || !videoTrack || !torchSupported) return;
    const nextState = !torchOn;
    try {
      await videoTrack.applyConstraints({
        advanced: [{ torch: nextState } as MediaTrackConstraintSet],
      });
      setTorchOn(nextState);
    } catch {
      // Ignore unsupported torch toggle
    }
  };

  const handleSwitchCamera = () => {
    if (!isActive || devices.length < 2) return;
    const activeTrackId = streamRef.current?.getVideoTracks()[0]?.getSettings().deviceId;
    const currentId = selectedDeviceId || activeTrackId;
    const currentIndex = devices.findIndex((d) => d.deviceId === currentId);
    const nextIndex = currentIndex === -1 ? 0 : (currentIndex + 1) % devices.length;
    const nextDeviceId = devices[nextIndex]?.deviceId;
    primeStreamFromGesture(nextDeviceId);
    setSelectedDeviceId(nextDeviceId);
  };

  const handleTapToPlay = () => {
    const videoEl = videoRef.current;
    if (!videoEl) return;
    videoEl.muted = true;
    videoEl
      .play()
      .then(() => {
        setNeedsTapToPlay(false);
        setIsStarting(false);
      })
      .catch(() => {
        handleRetryButtonClick();
      });
  };

  return (
    <section
      aria-label={strings.modalTitle}
      className="bg-neutral-950 text-white border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-hidden shadow-sm"
    >
      {/* Inline Scanner Control Bar (Camera ON/OFF, Flash, Switch Camera) */}
      <div className="px-3.5 sm:px-4 py-2.5 bg-neutral-900 border-b border-neutral-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#F75D08]/15 border border-[#F75D08]/35 flex items-center justify-center shrink-0">
            <Camera className="w-4 h-4 text-[#FE8F45]" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-white truncate">
              {strings.modalTitle}
            </h2>
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-neutral-400">
              <span>{isActive ? strings.liveBadge : strings.pausedBadge}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{strings.guideHint}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Flash / Torch Toggle */}
          <button
            type="button"
            onClick={handleToggleTorch}
            disabled={!isActive || !torchSupported}
            aria-label={torchOn ? strings.torchOff : strings.torchOn}
            title={torchOn ? strings.torchOff : strings.torchOn}
            className={`min-h-[44px] px-3 inline-flex items-center justify-center gap-1.5 text-xs font-bold rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              torchOn
                ? 'bg-[#F75D08] text-neutral-950 border-[#F75D08]'
                : 'bg-neutral-950 text-neutral-200 border-neutral-700 hover:border-neutral-500'
            }`}
          >
            <Flashlight className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">
              {torchOn ? strings.torchOff : strings.torchOn}
            </span>
          </button>

          {/* Switch Camera */}
          <button
            type="button"
            onClick={handleSwitchCamera}
            disabled={!isActive || devices.length < 2}
            aria-label={strings.switchCamera}
            title={strings.switchCamera}
            className="min-h-[44px] px-3 inline-flex items-center justify-center gap-1.5 text-xs font-bold bg-neutral-950 text-neutral-200 border border-neutral-700 hover:border-neutral-500 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{strings.switchCamera}</span>
          </button>

          {/* Camera ON / OFF Toggle */}
          <button
            type="button"
            onClick={handleToggleButtonClick}
            aria-pressed={isActive}
            className={`min-h-[44px] px-3.5 sm:px-4 inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-bold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F75D08] ${
              isActive
                ? 'bg-neutral-800 hover:bg-neutral-700 text-white border border-neutral-600'
                : 'bg-[#D94B02] dark:bg-[#F75D08] hover:bg-[#BE4000] dark:hover:bg-[#FE8F45] text-white dark:text-neutral-950'
            }`}
          >
            {isActive ? (
              <>
                <VideoOff className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{strings.stopCamera}</span>
              </>
            ) : (
              <>
                <Video className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{strings.startCamera}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Inline Camera Viewport (Video element always mounted to preserve mobile/iframe playback) */}
      <div
        className={
          isActive
            ? 'relative h-44 sm:h-48 md:h-52 w-full bg-black overflow-hidden'
            : 'h-0 overflow-hidden opacity-0 pointer-events-none'
        }
      >
        <video
          ref={videoRef}
          muted
          playsInline
          autoPlay
          onPlaying={() => {
            setIsStarting(false);
            setNeedsTapToPlay(false);
          }}
          className="w-full h-full object-cover"
        />

        {/* Viewfinder Framing Corners + Red Horizontal Laser Guide Line */}
        {isActive && !errorMessage && !isStarting && !needsTapToPlay && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center p-3 sm:p-5">
            <div
              className={`relative w-full max-w-md h-24 sm:h-32 rounded-2xl border-2 transition-colors duration-150 ${
                scanPulse
                  ? 'border-emerald-400 bg-emerald-500/15'
                  : 'border-white/45'
              }`}
            >
              <span className="absolute -top-0.5 -start-0.5 w-5 h-5 border-t-4 border-s-4 border-[#F75D08] rounded-tl-xl" />
              <span className="absolute -top-0.5 -end-0.5 w-5 h-5 border-t-4 border-e-4 border-[#F75D08] rounded-tr-xl" />
              <span className="absolute -bottom-0.5 -start-0.5 w-5 h-5 border-b-4 border-s-4 border-[#F75D08] rounded-bl-xl" />
              <span className="absolute -bottom-0.5 -end-0.5 w-5 h-5 border-b-4 border-e-4 border-[#F75D08] rounded-br-xl" />

              <div
                aria-hidden="true"
                className="absolute inset-x-3 top-1/2 -translate-y-1/2 h-0.5 bg-red-600 shadow-[0_0_12px_rgba(220,38,38,0.95)]"
              />
            </div>
          </div>
        )}

        {/* Bottom Scrim with Live Feedback */}
        {isActive && !errorMessage && !isStarting && !needsTapToPlay && (
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-3.5 py-2 flex items-center justify-between gap-3 pointer-events-none">
            <span className="text-xs text-neutral-200 truncate">
              {strings.guideHint}
            </span>
            {lastScannedFeedback && (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300 truncate max-w-[60%]">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{lastScannedFeedback}</span>
              </span>
            )}
          </div>
        )}

        {isActive && isStarting && !errorMessage && (
          <div className="absolute inset-0 bg-black/75 flex items-center justify-center p-4 text-center">
            <p className="text-xs sm:text-sm font-medium text-neutral-200">
              {strings.starting}
            </p>
          </div>
        )}

        {isActive && needsTapToPlay && !isStarting && !errorMessage && (
          <div className="absolute inset-0 bg-black/75 flex items-center justify-center p-4 text-center">
            <button
              type="button"
              onClick={handleTapToPlay}
              className="min-h-[44px] px-5 inline-flex items-center justify-center gap-2 text-sm font-bold rounded-xl bg-[#F75D08] text-neutral-950 hover:bg-[#FE8F45] cursor-pointer"
            >
              <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{strings.tapToPlay}</span>
            </button>
          </div>
        )}

        {isActive && errorMessage && (
          <div className="absolute inset-0 bg-neutral-950/95 flex flex-col items-center justify-center gap-3 p-4 text-center">
            <CameraOff className="w-7 h-7 text-rose-400" aria-hidden="true" />
            <p className="text-xs sm:text-sm text-neutral-200 leading-relaxed max-w-md">
              {errorMessage}
            </p>
            <button
              type="button"
              onClick={handleRetryButtonClick}
              className="min-h-[44px] px-4 inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-bold rounded-xl bg-[#F75D08] text-neutral-950 hover:bg-[#FE8F45] cursor-pointer"
            >
              <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{strings.retryButton}</span>
            </button>
          </div>
        )}
      </div>

      {!isActive && (
        <div className="px-4 py-2.5 bg-neutral-950 text-center sm:text-start">
          <p className="text-xs text-neutral-300">
            {strings.pausedHint}
          </p>
        </div>
      )}
    </section>
  );
}
