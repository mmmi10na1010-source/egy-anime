import React, { useState } from 'react';
import { X, Check, Megaphone, Info, Zap } from 'lucide-react';
import { AdSettings } from '../types';
import { DEFAULT_SMARTLINK_URL } from './SmartBannerAd';

interface AdsManagerModalProps {
  initialSettings: AdSettings;
  onSave: (settings: AdSettings) => void;
  onClose: () => void;
}

export const AdsManagerModal: React.FC<AdsManagerModalProps> = ({
  initialSettings,
  onSave,
  onClose
}) => {
  const [isEnabled, setIsEnabled] = useState(
    initialSettings.isEnabled !== undefined ? initialSettings.isEnabled : true
  );
  const [smartlinkUrl, setSmartlinkUrl] = useState(
    initialSettings.smartlinkUrl || DEFAULT_SMARTLINK_URL
  );
  const [headerScript, setHeaderScript] = useState(initialSettings.headerScript || '');
  const [playerBannerHtml, setPlayerBannerHtml] = useState(initialSettings.playerBannerHtml || '');
  const [homeBannerHtml, setHomeBannerHtml] = useState(initialSettings.homeBannerHtml || '');
  const [episodesBannerHtml, setEpisodesBannerHtml] = useState(
    initialSettings.episodesBannerHtml || ''
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      isEnabled,
      smartlinkUrl: smartlinkUrl.trim(),
      headerScript: headerScript.trim(),
      playerBannerHtml: playerBannerHtml.trim(),
      homeBannerHtml: homeBannerHtml.trim(),
      episodesBannerHtml: episodesBannerHtml.trim()
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-[#141414] border border-[#262626] rounded-3xl p-6 sm:p-7 shadow-2xl my-auto max-h-[92vh] overflow-y-auto space-y-5 animate-in fade-in duration-200">
        <div className="flex items-center justify-between border-b border-[#262626] pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-white text-[#0d0d0d] shadow-md">
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                <span>إدارة إعلانات موقع ايجي أنمي (EgyAnime)</span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-[#1f1f1f] border border-[#333] text-white font-mono">
                  ADS MANAGER
                </span>
              </h2>
              <p className="text-xs text-neutral-400">
                تحكم كامل في شبكات Adsterra وMonetag والبنرات الممولة لزيادة الأرباح
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-[#1c1c1c] text-neutral-400 hover:text-white hover:bg-[#262626] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="p-3.5 rounded-2xl bg-[#161616] border border-[#262626] space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-white">
              <Zap className="w-4 h-4 text-white" />
              <span>الشبكات الإعلانية المفعلة حالياً لموقع EgyAnime:</span>
            </div>
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              {[
                'Monetag Service Worker (#12435954)',
                'Monetag OnClick (#12436036)',
                'Monetag Vignette (#12436042)',
                'Adsterra Popunder (EgyAnime)',
                'Adsterra Social Bar (EgyAnime)',
                'Adsterra Banner 320x50'
              ].map((zone) => (
                <span
                  key={zone}
                  className="px-2.5 py-1 rounded-lg bg-[#1f1f1f] border border-[#333] text-neutral-200 font-semibold"
                >
                  ✓ {zone}
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between p-4 rounded-2xl bg-[#161616] border border-[#262626]">
            <div>
              <h4 className="text-sm font-bold text-white">تفعيل بنرات وروابط Smartlink الإعلانية</h4>
              <p className="text-xs text-neutral-400">
                تظهر في الرئيسية، فوق الحلقات، وفي زر التحميل السريع وأسفل المشغل
              </p>
            </div>

            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={isEnabled}
                onChange={(e) => setIsEnabled(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-neutral-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-[#0d0d0d] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-[#0d0d0d] after:border-neutral-400 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-white"></div>
            </label>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-neutral-200">
              رابط Smartlink للتحميل السريع والبنرات التفاعلية (Adsterra / Monetag Direct Link)
            </label>
            <input
              type="text"
              value={smartlinkUrl}
              onChange={(e) => setSmartlinkUrl(e.target.value)}
              placeholder="https://..."
              dir="ltr"
              className="w-full bg-[#1a1a1a] border border-[#2f2f2f] focus:border-white rounded-xl px-3.5 py-2.5 text-xs text-white font-mono outline-none text-left"
            />
          </div>

          <div className="p-3.5 rounded-xl bg-[#181818] border border-[#2a2a2a] text-neutral-200 text-xs flex items-start gap-2.5">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-white" />
            <div className="space-y-1">
              <p className="font-bold text-white">لزيادة الدخل بشكل إضافي (بنرات Native &amp; 728x90):</p>
              <p className="text-neutral-400 text-[11px] leading-relaxed">
                يمكنك وضع أكواد Native Banner أو 300x250 / 728x90 من Adsterra أو Monetag في الخانات أدناه لتظهر بجانب Smartlink في كل الصفحات.
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-neutral-200">
              كود إضافي في الهيدر (Header Script - مثل In-Page Push أو Anti-AdBlock)
            </label>
            <textarea
              rows={2}
              value={headerScript}
              onChange={(e) => setHeaderScript(e.target.value)}
              placeholder='<script async src="..."></script>'
              dir="ltr"
              className="w-full bg-[#1a1a1a] border border-[#2f2f2f] focus:border-white rounded-xl p-3 text-xs text-white font-mono outline-none text-left"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-neutral-200">
              كود بنر أسفل مشغل الفيديو (Player Banner / Native Ads)
            </label>
            <textarea
              rows={2}
              value={playerBannerHtml}
              onChange={(e) => setPlayerBannerHtml(e.target.value)}
              placeholder="<!-- ضع كود البنر هنا HTML أو Script -->"
              dir="ltr"
              className="w-full bg-[#1a1a1a] border border-[#2f2f2f] focus:border-white rounded-xl p-3 text-xs text-white font-mono outline-none text-left"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-neutral-200">
              كود بنر فوق قائمة الحلقات (Episodes Page Banner)
            </label>
            <textarea
              rows={2}
              value={episodesBannerHtml}
              onChange={(e) => setEpisodesBannerHtml(e.target.value)}
              placeholder="<!-- ضع كود البنر لصفحة الأنمي والحلقات هنا -->"
              dir="ltr"
              className="w-full bg-[#1a1a1a] border border-[#2f2f2f] focus:border-white rounded-xl p-3 text-xs text-white font-mono outline-none text-left"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-neutral-200">
              كود بنر الصفحة الرئيسية (Home Banner)
            </label>
            <textarea
              rows={2}
              value={homeBannerHtml}
              onChange={(e) => setHomeBannerHtml(e.target.value)}
              placeholder="<!-- ضع كود بنر الصفحة الرئيسية هنا -->"
              dir="ltr"
              className="w-full bg-[#1a1a1a] border border-[#2f2f2f] focus:border-white rounded-xl p-3 text-xs text-white font-mono outline-none text-left"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#262626]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[#1c1c1c] hover:bg-[#262626] text-neutral-300 hover:text-white border border-[#2f2f2f] text-xs font-semibold transition-colors"
            >
              إلغاء
            </button>

            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-white hover:bg-neutral-200 text-[#0d0d0d] text-xs font-black shadow-md transition-all flex items-center gap-1.5 active:scale-95"
            >
              <Check className="w-4 h-4" />
              <span>حفظ إعدادات الإعلانات</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
