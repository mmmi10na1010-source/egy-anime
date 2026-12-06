import React, { useEffect } from 'react';
import { EgyAnimeLogo, playEgyAnimeIntroSound } from './EgyAnimeLogo';

interface EgyAnimeIntroModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const EgyAnimeIntroModal: React.FC<EgyAnimeIntroModalProps> = ({
  isOpen,
  onClose
}) => {
  useEffect(() => {
    if (isOpen) {
      playEgyAnimeIntroSound();
      const timer = setTimeout(() => {
        onClose();
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#0d0d0d] flex flex-col items-center justify-center overflow-hidden animate-in fade-in duration-300">
      <div className="absolute w-[480px] h-[480px] bg-gradient-to-r from-white/10 via-neutral-200/10 to-neutral-400/10 rounded-full blur-[130px] pointer-events-none" />

      <button
        onClick={onClose}
        className="absolute top-6 left-6 px-4 py-2 rounded-xl bg-[#161616] border border-[#262626] text-neutral-300 hover:text-white hover:border-white/60 text-xs font-semibold transition-colors z-20"
      >
        تخطي
      </button>

      <div className="relative z-10 flex flex-col items-center justify-center transform transition-transform duration-700 scale-125">
        <EgyAnimeLogo size="xl" withAnimation={false} />
      </div>
    </div>
  );
};
