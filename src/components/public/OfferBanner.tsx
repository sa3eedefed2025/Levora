import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Clock } from 'lucide-react';
import { MatchedOffer } from '../../hooks/useOffers';

interface OfferBannerProps {
  offer: MatchedOffer | null;
  onDismiss: () => void;
  isArabic: boolean;
}

export const OfferBanner: React.FC<OfferBannerProps> = ({ offer, onDismiss, isArabic }) => {
  if (!offer) return null;

  const showCountdown = offer.expiresInSeconds !== undefined && offer.expiresInSeconds < 3600; // less than 1 hour

  return (
    <AnimatePresence>
      <motion.div
        initial={{ height: 0, opacity: 0 }}
        animate={{ height: 'auto', opacity: 1 }}
        exit={{ height: 0, opacity: 0 }}
        className={`text-white overflow-hidden ${offer.isFirestore ? 'bg-indigo-600' : 'bg-neutral-900'}`}
      >
        <div className="max-w-screen-md mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
             <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                <span className="text-lg">{offer.emoji}</span>
             </div>
             <div>
                <p className={`text-[11px] font-black uppercase tracking-widest leading-tight ${isArabic ? 'font-sans' : ''}`}>
                   {offer.text}
                </p>
                {showCountdown && (
                  <div className="flex items-center gap-1 mt-0.5 text-[9px] font-bold text-white/60 uppercase tracking-tighter">
                    <Clock size={10} />
                    ينتهي قريباً
                  </div>
                )}
             </div>
          </div>
          <button 
            onClick={onDismiss}
            className="p-1 hover:bg-white/10 rounded-full transition-colors shrink-0"
          >
            <X size={16} className="text-white/60" />
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
