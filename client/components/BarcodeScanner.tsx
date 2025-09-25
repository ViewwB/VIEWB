import React, { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface BarcodeScannerProps {
  open: boolean;
  onClose: () => void;
  onBarcode: (code: string) => Promise<boolean> | boolean; // returns true if resolved (product found/handled)
  title?: string;
  allowTorch?: boolean;
  allowManual?: boolean;
}

const supportsBarcodeDetector = typeof (globalThis as any).BarcodeDetector !== "undefined";

type BarcodeDetectorType = {
  new (options?: { formats?: string[] }): {
    detect: (image: CanvasImageSource | HTMLVideoElement | ImageBitmap | OffscreenCanvas) => Promise<{ rawValue: string }[]>;
  };
};

export const BarcodeScanner: React.FC<BarcodeScannerProps> = ({ open, onClose, onBarcode, title = "Scan Products", allowTorch = true, allowManual = true }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [torchOn, setTorchOn] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualCode, setManualCode] = useState("");
  const scanningRef = useRef(false);
  const lastScanAtRef = useRef<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function start() {
      if (!open) return;
      setError(null);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
        if (cancelled) return;
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          scanningRef.current = true;
          if (supportsBarcodeDetector) {
            scanLoop();
          }
        }
      } catch (e) {
        setError("Camera access denied or unavailable");
      }
    }
    start();
    return () => {
      cancelled = true;
      stopStream();
      scanningRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
  };

  const toggleTorch = async () => {
    try {
      const track = streamRef.current?.getVideoTracks?.()[0];
      if (!track) return;
      // @ts-ignore
      const cap = track.getCapabilities?.();
      if (cap && (cap as any).torch) {
        // @ts-ignore
        await track.applyConstraints({ advanced: [{ torch: !torchOn }] });
        setTorchOn(v => !v);
      }
    } catch {
      // ignore
    }
  };

  const handleManualSubmit = async () => {
    const code = manualCode.trim();
    if (!code) return;
    await onBarcode(code);
    setManualCode("");
  };

  const scanLoop = async () => {
    if (!supportsBarcodeDetector) return;
    const Detector = (globalThis as any).BarcodeDetector as BarcodeDetectorType;
    const detector = new Detector({ formats: ["qr_code", "code_128", "ean_13", "ean_8", "upc_a", "upc_e", "itf", "codabar", "code_39"] });

    const tick = async () => {
      if (!scanningRef.current || !videoRef.current) return;
      try {
        const codes = await detector.detect(videoRef.current);
        if (codes && codes.length) {
          const now = Date.now();
          for (const c of codes) {
            const val = (c.rawValue || "").trim();
            if (!val) continue;
            const last = lastScanAtRef.current[val] || 0;
            if (now - last < 1000) continue; // throttle same code 1s
            lastScanAtRef.current[val] = now;
            try {
              const res = await onBarcode(val);
              if (res && navigator.vibrate) navigator.vibrate(30);
            } catch {
              // ignore per-scan errors
            }
          }
        }
      } catch {
        // ignore detection errors
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/90 text-white">
      <div className="absolute inset-0 flex flex-col">
        <div className="p-4 text-center text-base font-medium">{title}</div>
        <div className="relative flex-1">
          <video ref={videoRef} className="absolute inset-0 w-full h-full object-cover" playsInline muted />
          {/* Framing guide */}
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <div className="w-72 h-40 border-2 border-white/80 rounded-md"></div>
          </div>
          <div className="absolute bottom-24 left-0 right-0 text-center text-sm opacity-90">Align barcode within frame</div>
          {error && (
            <div className="absolute inset-0 flex items-center justify-center p-6">
              <Card className="bg-white/95 text-gray-900 max-w-sm w-full">
                <CardContent className="p-4 text-center">
                  <div className="font-medium mb-2">{error}</div>
                  <div className="text-sm text-gray-600">Use Manual Entry to continue.</div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
        {/* Sticky bottom bar */}
        <div className="sticky bottom-0 bg-black/70 backdrop-blur border-t border-white/10 p-3 flex items-center justify-between">
          <Button variant="secondary" onClick={() => { stopStream(); onClose(); }}>Close</Button>
          <div className="flex gap-2">
            {allowTorch && (
              <Button variant="outline" onClick={toggleTorch}>{torchOn ? "Torch Off" : "Torch"}</Button>
            )}
            {allowManual && (
              <Button variant="outline" onClick={() => setManualOpen(v => !v)}>Manual Entry</Button>
            )}
          </div>
        </div>
        {allowManual && manualOpen && (
          <div className="absolute bottom-16 left-0 right-0 mx-3">
            <Card className="bg-white text-gray-900">
              <CardContent className="p-3 flex items-center gap-2">
                <input
                  className="flex-1 border rounded px-3 py-2 text-sm"
                  placeholder="Enter barcode manually"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                />
                <Button onClick={handleManualSubmit}>Add</Button>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};

export default BarcodeScanner;
