import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export function RealQRCode({ 
  value = 'https://liembarbershop-os.netlify.app', 
  size = 200, 
  className = '',
  centerIcon = null
}) {
  const [dataUrl, setDataUrl] = useState('');

  useEffect(() => {
    if (!value) return;

    // Generate High Quality Real Scannable QR Code Data URL (100% Offline & Universal)
    QRCode.toDataURL(value, {
      width: size * 2, // 2x for sharp retina displays
      margin: 2,
      color: {
        dark: '#000000',
        light: '#ffffff'
      },
      errorCorrectionLevel: 'H' // High error correction level allows center logo
    })
    .then(url => setDataUrl(url))
    .catch(err => {
      console.warn('Local QRCode fallback error:', err);
      // Online fallback if needed
      setDataUrl(`https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(value)}`);
    });
  }, [value, size]);

  return (
    <div className={`relative inline-block ${className}`} style={{ width: size, height: size }}>
      {dataUrl ? (
        <img 
          src={dataUrl} 
          alt={`QR Code: ${value}`} 
          className="w-full h-full rounded-2xl shadow-inner object-contain bg-white p-2"
        />
      ) : (
        <div className="w-full h-full bg-slate-200 rounded-2xl animate-pulse flex items-center justify-center text-xs text-slate-500">
          Đang tạo QR...
        </div>
      )}

      {/* Center Icon Overlay (Optional) */}
      {centerIcon && dataUrl && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-8 h-8 rounded-full bg-white border-2 border-amber-400 flex items-center justify-center text-sm shadow-md">
            {centerIcon}
          </div>
        </div>
      )}
    </div>
  );
}
