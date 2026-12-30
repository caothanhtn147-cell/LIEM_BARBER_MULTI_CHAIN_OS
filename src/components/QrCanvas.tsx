import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { AlertTriangle } from 'lucide-react';

interface QrCanvasProps {
  value: string;
  size?: number;
  label: string;
}

/**
 * 100% Local-Only Canvas QR Renderer.
 * Never falls back to third-party web QR APIs to prevent bank/customer payload leakage.
 */
export const QrCanvas: React.FC<QrCanvasProps> = ({ value, size = 188, label }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const canvas = canvasRef.current;
    if (!canvas || !value) return;

    QRCode.toCanvas(
      canvas,
      value,
      {
        width: size,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: {
          dark: '#000000',
          light: '#FFFFFF',
        },
      },
      (err) => {
        if (!active) return;
        if (err) {
          setError(err.message);
        } else {
          setError(null);
        }
      }
    );

    return () => {
      active = false;
    };
  }, [value, size]);

  if (error) {
    return (
      <div className="inline-flex flex-col items-center gap-2 p-4 rounded-xl border border-heritage-oxblood bg-heritage-oxbloodSoft text-heritage-ivory text-sm">
        <AlertTriangle className="w-5 h-5" aria-hidden="true" />
        <span>Không thể dựng mã QR cục bộ</span>
      </div>
    );
  }

  return (
    <div className="inline-flex flex-col items-center bg-white p-2.5 rounded-xl border border-heritage-brass/40">
      <canvas ref={canvasRef} width={size} height={size} aria-label={label} role="img" />
    </div>
  );
};
