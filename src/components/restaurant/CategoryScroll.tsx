import React from 'react';
import { List } from 'lucide-react';
import { safeText } from '../../lib/render';

interface CategoryScrollProps {
  categories: (string | { name: string, image?: string })[];
  activeCategory: string;
  onSelect: (category: string) => void;
  primaryColor: string;
  darkMode?: boolean;
  theme?: any;
}

export const CategoryScroll = ({ categories, activeCategory, onSelect, primaryColor, darkMode, theme = {} }: CategoryScrollProps) => {
  const shape = theme.categoryShape || 'pills'; // pills, tabs
  const activeColor = theme.categoryActiveColor || primaryColor;
  const scrollBehavior = theme.categoryScrollBehavior || 'snap';
  const showIcons = theme.showCategoryIcons === true;
  const isElegant = theme.id?.toLowerCase() === 'elegant';
  const isClassic = theme.id?.toLowerCase() === 'classic';
  const isModern = theme.id?.toLowerCase() === 'modern';

  if (isModern) {
    return (
      <div className={`flex gap-3 sm:gap-5 overflow-x-auto px-4 py-3 sm:px-6 sm:py-4 scrollbar-hide ${darkMode ? 'bg-neutral-950' : 'bg-white'}`}>
        {categories.map((cat, idx) => {
          const name = typeof cat === 'string' ? cat : cat.name;
          const image = typeof cat === 'string' ? null : cat.image;
          const isActive = activeCategory === name;
          const isAll = name === 'الكل' || name === 'All';

          return (
            <button
              key={`${name}-${idx}`}
              onClick={() => onSelect(name)}
              className="flex flex-col items-center gap-2 transition-all duration-300 shrink-0"
            >
              <div 
                className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center overflow-hidden transition-all duration-300 ${
                  isActive ? 'ring-2 ring-offset-1 scale-110' : 'ring-1 ring-neutral-100 hover:ring-neutral-200'
                }`}
                style={{ 
                  boxShadow: isActive ? `0 0 0 2px white, 0 0 0 4px ${activeColor}` : undefined,
                  backgroundColor: isAll ? (isActive ? activeColor : '#f3f4f6') : undefined
                }}
              >
                {isAll ? (
                  <List size={18} className={isActive ? 'text-white' : 'text-neutral-400'} />
                ) : image ? (
                  <img src={image} className="w-full h-full object-cover" alt={name} />
                ) : (
                  <div className="w-full h-full bg-neutral-100 flex items-center justify-center text-neutral-300">
                    <List size={14} />
                  </div>
                )}
              </div>
              <span 
                className={`text-[10px] font-black uppercase tracking-tighter ${
                  isActive ? 'text-neutral-900 border-b-2' : 'text-neutral-400'
                }`}
                style={{ borderColor: isActive ? activeColor : 'transparent' }}
              >
                {safeText(name)}
              </span>
            </button>
          )
        })}
      </div>
    );
  }

  return (
    <div 
      className={`flex gap-2 overflow-x-auto px-5 py-3 scrollbar-hide border-b transition-all duration-300 ${
        scrollBehavior === 'snap' ? 'snap-x' : ''
      } ${
        darkMode 
          ? 'bg-neutral-950 border-white/5' 
          : isElegant || isClassic
          ? 'border-transparent' 
          : 'bg-white border-neutral-100'
      }`}
    >
      {categories.map((cat, idx) => {
        const category = typeof cat === 'string' ? cat : cat.name;
        return (
          <button
            key={`${category}-${idx}`}
            onClick={() => onSelect(category)}
            className={`whitespace-nowrap px-6 py-2.5 text-xs font-black transition-all duration-300 ${
              scrollBehavior === 'snap' ? 'snap-center' : ''
            } ${
              shape === 'pills' ? 'rounded-full' : 'rounded-none border-t-0 border-x-0'
            } ${
              activeCategory === category 
                ? 'text-white shadow-lg' 
                : darkMode 
                  ? 'text-neutral-500 bg-neutral-900/50 border-transparent hover:text-neutral-300'
                  : isElegant || isClassic
                    ? 'bg-neutral-50 text-neutral-400 border-transparent hover:text-neutral-600'
                    : 'text-neutral-400 bg-neutral-50 border-transparent hover:text-neutral-600' 
            } ${!isElegant && !isClassic && activeCategory === category ? 'border-transparent' : 'border-transparent'}`}
            style={{ 
              backgroundColor: activeCategory === category ? activeColor : undefined,
              color: activeCategory === category ? '#FFFFFF' : undefined,
              borderBottomColor: shape === 'tabs' && activeCategory === category ? activeColor : undefined,
              boxShadow: activeCategory === category && !isElegant && !isClassic ? `0 8px 15px -4px ${activeColor}55` : (activeCategory === category && isClassic ? `0 4px 12px ${activeColor}44` : 'none')
            }}
          >
             <div className="flex items-center gap-2">
               {showIcons && category !== 'الكل' && category !== 'All' && <List size={12} />}
               <span className={`${isElegant || isClassic ? 'font-black text-sm' : 'uppercase tracking-widest'}`}>{safeText(category)}</span>
             </div>
          </button>
        )
      })}
    </div>
  );
};
