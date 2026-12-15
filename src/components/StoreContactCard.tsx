import React, { useState } from 'react';
import { Phone, Mail, MapPin, Clock, Globe, Check, Copy } from 'lucide-react';
import { StoreSettings } from '../types/catalog';

interface StoreContactCardProps {
  settings: StoreSettings;
  availableCount: number;
  totalCount: number;
}

export const StoreContactCard: React.FC<StoreContactCardProps> = ({
  settings,
  availableCount,
  totalCount,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopyInfo = () => {
    const lines = [
      `${settings.storeName} — ${settings.tagline}`,
      `Products: ${availableCount} available (${totalCount} total)`,
      `Address: ${settings.address}`,
      `Phone: ${settings.phone}`,
      settings.email ? `Email: ${settings.email}` : '',
      settings.hours ? `Hours: ${settings.hours}` : '',
      settings.website ? `Website: ${settings.website}` : '',
    ].filter(Boolean);

    navigator.clipboard?.writeText(lines.join('\n')).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const displayHost = settings.website
    ? settings.website.replace(/^https?:\/\//, '')
    : '';

  const cardInner = (
    <div className="bg-white text-slate-900 border border-slate-300/90 rounded-md p-4 shadow-sm">
      <div className="pb-2.5 border-b border-slate-200 text-center">
        <div className="flex items-center justify-center gap-2">
          <span className="w-8 h-8 rounded bg-slate-900 text-white font-display font-bold text-xs flex items-center justify-center shrink-0">
            {settings.storeName
              .split(' ')
              .map((w) => w[0])
              .join('')
              .slice(0, 2)
              .toUpperCase()}
          </span>
          <span className="font-display text-base font-bold text-slate-900 leading-tight">
            {settings.storeName}
          </span>
        </div>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mt-2">
          Contact Us
        </p>
      </div>

      <div className="pt-3 space-y-2.5 text-left">
        <a
          href={`tel:${settings.phone.replace(/\s+/g, '')}`}
          className="flex items-start gap-2 text-xs text-slate-800 hover:text-blue-700"
        >
          <Phone className="w-3.5 h-3.5 text-slate-500 mt-0.5 shrink-0" />
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              Phone
            </div>
            <div className="font-bold text-sm text-slate-900 tabular-nums hover:underline">
              {settings.phone}
            </div>
          </div>
        </a>

        {settings.email && (
          <a
            href={`mailto:${settings.email}`}
            className="flex items-start gap-2 text-xs text-slate-800 hover:text-blue-700 break-all"
          >
            <Mail className="w-3.5 h-3.5 text-slate-500 mt-0.5 shrink-0" />
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                Email
              </div>
              <div className="font-medium text-blue-700 hover:underline">
                {settings.email}
              </div>
            </div>
          </a>
        )}

        {settings.address && (
          <div className="flex items-start gap-2 text-xs text-slate-700">
            <MapPin className="w-3.5 h-3.5 text-slate-500 mt-0.5 shrink-0" />
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                Address
              </div>
              <div className="leading-snug">{settings.address}</div>
            </div>
          </div>
        )}

        {settings.hours && (
          <div className="flex items-start gap-2 text-xs text-slate-700">
            <Clock className="w-3.5 h-3.5 text-slate-500 mt-0.5 shrink-0" />
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                Hours
              </div>
              <div className="leading-snug">{settings.hours}</div>
            </div>
          </div>
        )}

        {displayHost && (
          <a
            href={
              settings.website.startsWith('http')
                ? settings.website
                : `https://${settings.website}`
            }
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-start gap-2 text-xs font-semibold text-blue-700 hover:underline break-all"
          >
            <Globe className="w-3.5 h-3.5 text-blue-700 mt-0.5 shrink-0" />
            <span>{displayHost}</span>
          </a>
        )}
      </div>

      <div className="mt-3.5 pt-2.5 border-t border-slate-200">
        <button
          type="button"
          onClick={handleCopyInfo}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-700" />
              <span>Contact Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy Store Info</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside
        aria-label="Contact Us"
        className="hidden min-[1360px]:block fixed top-1/2 -translate-y-1/2 w-[244px] print:hidden"
        style={{ left: 'calc((100vw - 210mm) / 4 - 122px)' }}
      >
        {cardInner}
      </aside>

      <div className="block min-[1360px]:hidden w-full max-w-[440px] mx-auto px-2.5 pb-8 print:hidden">
        {cardInner}
      </div>
    </>
  );
};
