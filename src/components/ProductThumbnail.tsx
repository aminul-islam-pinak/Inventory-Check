import React, { useState } from 'react';
import {
  Headphones,
  Watch,
  Speaker,
  BatteryCharging,
  Mic,
  Plug,
  Cable,
  Keyboard,
  Mouse,
  Car,
  Bike,
  Fan,
  Snowflake,
  Laptop,
  Smartphone,
  Wifi,
  PenTool,
  Package,
  Usb,
  Globe,
  Camera,
} from 'lucide-react';

interface ProductThumbnailProps {
  src?: string;
  alt: string;
  category: string;
  size?: 'sm' | 'lg';
}

function getCategoryIcon(category: string) {
  const c = category.toUpperCase();
  if (c.includes('EARBUD') || c.includes('OVER HEAD') || c.includes('NECKBAND') || c.includes('HEAD')) {
    return Headphones;
  }
  if (c.includes('WATCH') || c.includes('CLOCK')) return Watch;
  if (c.includes('SPEAKER')) return Speaker;
  if (c.includes('POWER BANK')) return BatteryCharging;
  if (c.includes('MICROPHONE')) return Mic;
  if (c.includes('CHARGER') || c.includes('ADAPTER')) return Plug;
  if (c.includes('CABLE')) return Cable;
  if (c.includes('USB') || c.includes('HUB')) return Usb;
  if (c.includes('KEYBOARD')) return Keyboard;
  if (c.includes('MOUSE')) return Mouse;
  if (c.includes('CAR')) return Car;
  if (c.includes('BIKE')) return Bike;
  if (c.includes('FAN')) return Fan;
  if (c.includes('COOLER')) return Snowflake;
  if (c.includes('LAPTOP')) return Laptop;
  if (c.includes('PHONE')) return Smartphone;
  if (c.includes('WIFI') || c.includes('GPS')) return Wifi;
  if (c.includes('PEN')) return PenTool;
  if (c.includes('TRIPOD')) return Camera;
  if (c.includes('TRAVEL')) return Globe;
  return Package;
}

export const ProductThumbnail: React.FC<ProductThumbnailProps> = ({
  src,
  alt,
  category,
  size = 'sm',
}) => {
  const [imgError, setImgError] = useState(false);
  const Icon = getCategoryIcon(category);

  const wrapperClass =
    size === 'sm'
      ? 'w-[50px] h-[50px] rounded border border-slate-200 bg-white overflow-hidden flex items-center justify-center shrink-0'
      : 'w-full aspect-square rounded-lg border border-slate-200 bg-white overflow-hidden flex items-center justify-center';

  if (src && !imgError) {
    return (
      <div className={wrapperClass}>
        <img
          src={src}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover block"
        />
      </div>
    );
  }

  return (
    <div
      className={`${wrapperClass} bg-gradient-to-br from-slate-50 to-slate-100 text-slate-500`}
      aria-label={alt}
    >
      <div className="flex flex-col items-center justify-center gap-1">
        <Icon className={size === 'sm' ? 'w-5 h-5 stroke-[1.75]' : 'w-14 h-14 stroke-[1.4]'} />
      </div>
    </div>
  );
};
