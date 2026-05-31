import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Offer } from '../../types';
import { safeText } from '../../lib/render';

interface OfferSliderProps {
  offers: Offer[];
  darkMode?: boolean;
}

export default function OfferSlider({ offers, darkMode }: OfferSliderProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const activeOffers = Array.isArray(offers) ? offers.filter(o => o && o.active) : [];

  if (activeOffers.length === 0) return null;

  const isProgrammaticScroll = useRef(false);

  useEffect(() => {
    if (activeOffers.length <= 1) return;

    const interval = setInterval(() => {
      setActiveIndex(prev => {
        const next = (prev + 1) % activeOffers.length;
        isProgrammaticScroll.current = true;
        return next;
      });
    }, 10000);

    return () => clearInterval(interval);
  }, [activeOffers.length]);

  useEffect(() => {
    if (isProgrammaticScroll.current && scrollRef.current) {
      const children = scrollRef.current.children;
      if (children[activeIndex]) {
        children[activeIndex].scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
          inline: 'center'
        });
      }
      
      const timeout = setTimeout(() => {
        isProgrammaticScroll.current = false;
      }, 1000);
      return () => clearTimeout(timeout);
    }
  }, [activeIndex]);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    if (isProgrammaticScroll.current) return;
    
    const container = e.currentTarget;
    const scrollLeft = Math.abs(container.scrollLeft);
    const width = container.offsetWidth;
    const index = Math.round(scrollLeft / width);
    
    if (index !== activeIndex && index < activeOffers.length) {
      setActiveIndex(index);
    }
  };

  return (
    <div className="w-full py-4 px-4 font-sans">
      <div 
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex overflow-x-auto snap-x snap-mandatory scrollbar-hide gap-3"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {activeOffers.map((offer) => (
          <div 
            key={offer.id}
            className="min-w-full sm:min-w-[400px] h-32 relative rounded-2xl overflow-hidden snap-center flex-shrink-0 shadow-sm"
          >
            {/* Background Image */}
            <img 
              src={offer.image} 
              alt={safeText(offer.title)}
              className="absolute inset-0 w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
            {/* Gradient Overlay & Text (Ads Mode compatible) */}
            {offer.showText !== false && (
              <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-transparent flex flex-col justify-center px-6">
                <span className={`text-[9px] font-black px-2 py-0.5 rounded-full w-fit mb-2 uppercase tracking-tighter ${offer.type === 'ad' ? 'bg-blue-400 text-black' : 'bg-yellow-400 text-black'}`}>
                  {offer.type === 'ad' ? '📢 إعلان هام' : '🔥 عرض خاص'}
                </span>
                <h3 className="text-white font-black text-lg leading-tight drop-shadow-md">{safeText(offer.title)}</h3>
                <p className="text-white/80 text-xs mt-1 font-medium drop-shadow-md">{safeText(offer.description)}</p>
                
                <motion.button 
                  whileTap={{ scale: 0.95 }}
                  className="mt-3 bg-white text-black text-[10px] font-black px-4 py-1.5 rounded-lg w-fit shadow-lg uppercase tracking-wider"
                >
                  إضافة للسلة
                </motion.button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Dots Indicator */}
      {activeOffers.length > 1 && (
        <div className="flex justify-center gap-1.5 mt-3">
          {activeOffers.map((_, i) => (
            <div 
              key={i}
              className={`h-1 rounded-full transition-all duration-300 ${i === activeIndex ? (darkMode ? 'w-4 bg-white' : 'w-4 bg-neutral-900') : (darkMode ? 'w-1 bg-white/20' : 'w-1 bg-neutral-200')}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
