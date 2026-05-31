import React from 'react';
import { Star, Plus, Minus, Leaf, Flame, ShoppingCart, Image as ImageIcon, ChevronRight } from 'lucide-react';
import { safeText } from '../../lib/render';

interface WhatsAppProductItemProps {
  product: any;
  cart: Record<string, { product: any, qty: number, size?: any }>;
  onUpdateQty: (size: any | null, delta: number) => void;
  onViewDetails?: (product: any) => void;
  theme: any;
  layout?: 'list' | 'grid';
}

export const WhatsAppProductItem = ({ product, cart, onUpdateQty, onViewDetails, theme, layout = 'list' }: WhatsAppProductItemProps) => {
  const isAvailable = product.isAvailable !== false && product.status !== 'sold_out';
  const primaryColor = theme.primary || '#FF5A1F';
  const buttonColor = theme.buttonColor || primaryColor;
  const borderRadius = theme.borderRadius !== undefined ? theme.borderRadius : 20;
  const showImages = theme.showImages !== false;
  const darkMode = theme.darkMode === true;
  const themeId = theme.id?.toLowerCase();
  const isElegant = themeId === 'elegant';
  const isClassic = themeId === 'classic';
  const isSunset = themeId === 'sunset';
  const isModern = themeId === 'modern';
  const lang = theme.lang || 'ar';
  const enableCart = theme.enableCart !== false;
  
  // Derived Styles
  const cardBackground = darkMode ? '#171717' : (theme.cardBackground || '#ffffff');
  const textColor = isElegant || isClassic ? '#1a1a1a' : (darkMode ? '#f3f4f6' : (theme.textColor || '#111827'));
  const mutedText = darkMode ? '#9ca3af' : (theme.mutedText || '#6b7280');
  const borderColor = darkMode ? 'rgba(255,255,255,0.05)' : (theme.borderColor || 'rgba(0,0,0,0.05)');
  
  // Layout Controls
  const style = theme.cardStyle || 'elevated'; 
  const isGrid = layout === 'grid';
  const imageAtTop = theme.imagePosition === 'top';
  
  const hasSizes = Array.isArray(product.sizes) && product.sizes.length > 0;
  const [selectedSizeId, setSelectedSizeId] = React.useState<string>(hasSizes ? product.sizes[0]?.id : '');
  const selectedSize = hasSizes ? product.sizes.find((s: any) => s.id === selectedSizeId) : null;
  const currentKey = selectedSize ? `${product.id}_${selectedSize.id}` : product.id;
  const currentQty = cart[currentKey]?.qty || 0;
  const displayPrice = (product.basePrice || product.price || 0) + (selectedSize?.price || 0);

  // Class Mapping
  const cardClasses = {
    elevated: isElegant || isClassic
      ? `shadow-none border-none` 
      : `shadow-[0_8px_40px_rgb(0,0,0,0.06)] border ${darkMode ? 'border-white/5' : 'border-neutral-100'}`,
    flat: `border ${darkMode ? 'border-white/10' : 'border-neutral-200'}`,
    minimal: 'bg-transparent border-b'
  };

  return (
    <div 
      onClick={() => {
        if (isClassic && !hasSizes) return;
        (isElegant || isClassic || isModern) && onViewDetails && onViewDetails(product);
      }}
      className={`relative w-full transition-all duration-300 ${isElegant || isClassic || isModern ? '' : `overflow-hidden ${cardClasses[style as keyof typeof cardClasses]} ${(isGrid || imageAtTop) && !isSunset ? 'text-center cursor-pointer' : imageAtTop && !isSunset ? 'text-center' : ''}`}`}
      style={isElegant || isClassic || isModern ? {} : { 
        backgroundColor: (style === 'minimal' ? 'transparent' : cardBackground), 
        borderRadius: (style === 'minimal' ? '0' : `${borderRadius}px`),
        padding: (imageAtTop ? '0px' : (isGrid ? '10px' : '15px')),
        borderColor: style === 'minimal' ? borderColor : undefined,
        gap: (imageAtTop ? '0px' : (isGrid ? '8px' : '12px'))
      }}
    >
      {isModern ? (
        <div 
          className="flex w-full bg-white rounded-[2.5rem] shadow-[0_10px_40px_rgba(0,0,0,0.04)] overflow-hidden items-center p-3 gap-5 transition-all hover:shadow-xl group min-h-[140px]"
        >
          {/* Image - Left Circular */}
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden shrink-0 border-4 border-neutral-50 shadow-inner">
            <img 
              src={product.image || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=200"} 
              alt={product.name}
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
            />
          </div>

          {/* Info - Center */}
          <div className="flex-1 min-w-0 flex flex-col justify-center">
            <h4 className="text-xl font-black text-neutral-900 truncate mb-1" style={{ color: textColor }}>
              {safeText((lang === 'en' ? product.nameEn : product.nameAr) || product.name)}
            </h4>
            <div className="text-xl font-black flex items-baseline gap-1 mb-1" style={{ color: primaryColor }}>
               <span>{Number(displayPrice) || 0}</span>
               <span className="text-[10px] font-black opacity-50 uppercase">{lang === 'en' ? 'EGP' : 'ج.م'}</span>
            </div>
            <p className="text-[11px] text-neutral-400 font-bold line-clamp-2 leading-relaxed h-8">
              {safeText((lang === 'en' ? product.descriptionEn : product.descriptionAr) || product.description || (lang === 'en' ? "Amazing taste and quality..." : "وصف المنتج هنا..."))}
            </p>
          </div>

          {/* Action - Right Circle Button */}
          <div className="shrink-0 mr-2 ml-2">
            {enableCart && isAvailable && (
              <div className="flex flex-col items-center gap-2">
                {currentQty > 0 && !hasSizes ? (
                  <div className="flex flex-col items-center gap-2 bg-neutral-900 text-white rounded-full p-1 shadow-lg animate-in zoom-in duration-300">
                    <button 
                      onClick={(e) => { e.stopPropagation(); onUpdateQty(null, 1); }}
                      className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 active:scale-90"
                    >
                      <Plus size={16} strokeWidth={3} />
                    </button>
                    <span className="text-sm font-black">{currentQty}</span>
                    <button 
                      onClick={(e) => { e.stopPropagation(); onUpdateQty(null, -1); }}
                      className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 active:scale-90"
                    >
                      <Minus size={16} strokeWidth={3} />
                    </button>
                  </div>
                ) : (
                  <button 
                    onClick={(e) => { e.stopPropagation(); hasSizes ? (onViewDetails && onViewDetails(product)) : onUpdateQty(null, 1); }}
                    className="w-12 h-12 rounded-full flex items-center justify-center text-white shadow-xl hover:scale-110 active:scale-95 transition-all duration-300"
                    style={{ 
                      backgroundColor: primaryColor,
                      boxShadow: `0 8px 25px ${primaryColor}44`
                    }}
                  >
                    {hasSizes ? <ChevronRight size={24} /> : <Plus size={24} strokeWidth={4} />}
                  </button>
                )}
              </div>
            )}
            {!isAvailable && (
              <div className="w-12 h-12 rounded-full bg-neutral-100 flex items-center justify-center text-[10px] font-black text-neutral-400 uppercase text-center leading-tight">
                {lang === 'en' ? 'Sold\nOut' : 'نفذ'}
              </div>
            )}
          </div>
        </div>
      ) : isElegant ? (
        <div className="flex w-full bg-white rounded-2xl shadow-sm overflow-hidden hover:shadow-md transition-all duration-300 group min-h-[130px]">
          {/* Product Image on the LEFT */}
          <div className="relative w-[120px] sm:w-[140px] shrink-0">
             <img 
               src={product.image || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400"} 
               alt={safeText(product.nameAr || product.name)} 
               className="w-full h-full object-cover"
             />
             {!isAvailable && (
               <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                 <span className="text-[10px] font-black text-white bg-red-600 px-2 py-1 rounded-full uppercase">SOLD OUT</span>
               </div>
             )}
          </div>

          {/* Content Section in center */}
          <div className="flex-1 flex flex-col justify-between p-4">
            <div className={`flex justify-between items-start gap-2 ${lang === 'en' ? 'flex-row' : 'flex-row-reverse'}`}>
              <div className={`flex-1 min-w-0 ${lang === 'en' ? 'text-left' : 'text-right'}`}>
                <h4 className="text-lg font-black text-neutral-900 leading-tight mb-1 truncate">
                  {safeText((lang === 'en' ? product.nameEn : product.nameAr) || product.name)}
                </h4>
                <div className={`flex items-start gap-1.5 overflow-hidden ${lang === 'en' ? 'flex-row' : 'flex-row-reverse'}`}>
                  <span className="text-sm mt-0.5 shrink-0">😊</span>
                  <p className="text-[11px] text-neutral-500 line-clamp-2 leading-relaxed">
                    {safeText((lang === 'en' ? product.descriptionEn : product.descriptionAr) || product.description || (lang === 'en' ? "Enjoy its delicious taste" : "استمتع بمذاقه اللذيذ"))}
                  </p>
                </div>
              </div>
              
              {/* Price on TOP RIGHT */}
              <div className={`${lang === 'en' ? 'text-right' : 'text-left'} shrink-0`}>
                <div className={`text-lg font-black flex items-baseline gap-1 ${lang === 'en' ? 'justify-end' : 'justify-start'}`} style={{ color: buttonColor }}>
                  <span>{Number(displayPrice) || 0}</span>
                  <span className="text-[10px] font-bold uppercase">{lang === 'en' ? 'EGP' : 'ج.م'}</span>
                </div>
              </div>
            </div>

            <div className={`flex items-center justify-between mt-3 gap-2 flex-row`}>
              {/* Cart Button - Always on the outer edge (Left in RTL, Right in LTR) */}
              {enableCart && (
                <div className="flex items-center gap-2 order-2">
                  {currentQty > 0 && !hasSizes && (
                    <button 
                      onClick={(e) => { e.stopPropagation(); onUpdateQty(null, -1); }}
                      className="w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-300 hover:scale-110 active:scale-95"
                      style={{ borderColor: buttonColor, color: buttonColor, backgroundColor: 'white' }}
                    >
                      <Minus size={18} strokeWidth={3} />
                    </button>
                  )}
                  <div className="shrink-0 relative">
                        <button 
                          onClick={(e) => { e.stopPropagation(); hasSizes ? (onViewDetails && onViewDetails(product)) : onUpdateQty(null, 1); }}
                          className="w-10 h-10 rounded-full text-white flex items-center justify-center shadow-md hover:scale-110 active:scale-95 transition-all duration-300"
                          style={{ backgroundColor: buttonColor }}
                        >
                          <ShoppingCart size={18} fill="currentColor" />
                        </button>
                    {currentQty > 0 && (
                      <span className={`absolute -top-1.5 -right-1.5 w-5 h-5 bg-white text-[10px] font-black flex items-center justify-center rounded-full border-2 shadow-sm`} style={{ color: buttonColor, borderColor: buttonColor }}>
                        {currentQty}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* View Options / Spacing - Always on the inner side (Right in RTL, Left in LTR) */}
              <div className="flex-1 order-1">
                {hasSizes && (
                    <button 
                      onClick={(e) => { e.stopPropagation(); onViewDetails && onViewDetails(product); }}
                      className="w-full h-9 rounded-full border font-black text-[11px] bg-white hover:text-white transition-all duration-300"
                      style={{ 
                        borderColor: buttonColor, 
                        color: buttonColor,
                      }}
                    >
                    {lang === 'en' ? 'View Options' : 'عرض الخيارات'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : isClassic ? (
        <div className="flex w-full bg-white rounded-[32px] shadow-[0_8px_30px_rgb(0,0,0,0.04)] overflow-hidden hover:shadow-[0_12px_40px_rgb(0,0,0,0.08)] transition-all duration-500 group">
          {/* Left Side: Info & Actions */}
          <div className="flex-1 flex flex-col p-6 pr-4">
            <div className="mb-2">
              <h4 className="text-2xl font-black text-neutral-900 leading-tight mb-1" style={{ fontFamily: theme.fontFamily }}>
                {safeText((lang === 'en' ? product.nameEn : product.nameAr) || product.name)}
              </h4>
              <p className="text-[13px] text-neutral-400 font-medium leading-relaxed line-clamp-2">
                {safeText((lang === 'en' ? product.descriptionEn : product.descriptionAr) || product.description || (lang === 'en' ? "Amazing taste and quality..." : "وصف المنتج هنا..."))}
              </p>
            </div>

            <div className="mt-auto flex items-center gap-3">
              {isAvailable ? (
                enableCart ? (
                  (currentQty > 0 && !hasSizes) ? (
                    <div 
                      className="flex-1 h-14 rounded-full flex items-center justify-between px-2 shadow-lg transition-all duration-300"
                      style={{ 
                        backgroundColor: buttonColor,
                        boxShadow: `0 10px 20px ${buttonColor}44`
                      }}
                    >
                      <button 
                        onClick={(e) => { e.stopPropagation(); onUpdateQty(null, -1); }}
                        className="w-10 h-10 rounded-full bg-white/20 text-white flex items-center justify-center transition-all hover:bg-white/30 active:scale-90"
                      >
                        <Minus size={20} strokeWidth={3} />
                      </button>
                      <div className="flex flex-col items-center">
                        <span className="text-white font-black text-[10px] leading-none uppercase tracking-tighter opacity-80">{lang === 'en' ? 'Added' : 'تمت الإضافة'}</span>
                        <span className="text-white font-black text-lg leading-none mt-1">{currentQty}</span>
                      </div>
                      <button 
                        onClick={(e) => { e.stopPropagation(); onUpdateQty(null, 1); }}
                        className="w-10 h-10 rounded-full bg-white/20 text-white flex items-center justify-center transition-all hover:bg-white/30 active:scale-90"
                      >
                        <Plus size={20} strokeWidth={3} />
                      </button>
                    </div>
                  ) : (
                    <button 
                      onClick={(e) => { e.stopPropagation(); hasSizes ? (onViewDetails && onViewDetails(product)) : onUpdateQty(null, 1); }}
                      className="flex-1 h-14 text-white rounded-full flex items-center justify-center gap-2 shadow-lg hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300"
                      style={{ 
                        backgroundColor: buttonColor,
                        boxShadow: `0 10px 20px ${buttonColor}33`
                      }}
                    >
                      <Plus size={20} strokeWidth={3} />
                      <span className="font-black text-sm">{lang === 'en' ? 'Add to order' : 'إضافة للطلب'}</span>
                      {currentQty > 0 && (
                        <div className="ml-2 w-6 h-6 bg-white rounded-full flex items-center justify-center text-[10px] font-black" style={{ color: buttonColor }}>
                          {currentQty}
                        </div>
                      )}
                    </button>
                  )
                ) : (
                  hasSizes ? (
                     <button 
                       onClick={(e) => { e.stopPropagation(); onViewDetails && onViewDetails(product); }}
                       className="flex-1 h-14 bg-neutral-100 text-neutral-900 rounded-full flex items-center justify-center font-black text-sm uppercase"
                     >
                       {lang === 'en' ? 'View Details' : 'عرض التفاصيل'}
                     </button>
                  ) : null
                )
              ) : (
                <div className="flex-1 h-14 bg-neutral-100 text-neutral-400 rounded-full flex items-center justify-center font-black text-sm uppercase">
                  {lang === 'en' ? 'Sold Out' : 'نفذ الكمية'}
                </div>
              )}
            </div>
          </div>

          {/* Right Side: Image & Price */}
          <div className="w-[140px] sm:w-[180px] p-4 flex flex-col gap-3">
             <div className="relative aspect-square w-full">
                <img 
                  src={product.image || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400"} 
                  alt={safeText(product.nameAr || product.name)} 
                  className="w-full h-full object-cover rounded-[24px]"
                />
                {!isAvailable && (
                  <div className="absolute inset-0 bg-black/40 rounded-[24px] flex items-center justify-center">
                    <span className="text-[10px] font-black text-white uppercase">{lang === 'en' ? 'Sold Out' : 'نفذت'}</span>
                  </div>
                )}
             </div>
             <div className="text-center mt-auto">
                <div className="text-2xl font-black text-neutral-900 flex items-baseline justify-center gap-1">
                   <span>{Number(displayPrice) || 0}</span>
                   <span className="text-[10px] font-black text-neutral-400 uppercase">{lang === 'en' ? 'EGP' : 'ج.م'}</span>
                </div>
             </div>
          </div>
        </div>
      ) : (
        <div className={`flex ${isGrid || imageAtTop ? 'flex-col' : 'flex-row'} gap-4 flex-1`}>
          {/* Product Image */}
          <div className={`flex flex-col items-center ${isGrid || imageAtTop ? 'w-full' : 'w-auto'} gap-3`}>
            {showImages && (
            <div className={`relative flex-shrink-0 w-full text-center flex justify-center ${imageAtTop ? (isElegant ? 'p-6' : 'p-0') : ''}`}>
              <img 
                src={product.image || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400"} 
                alt={safeText(product.nameAr || product.name)} 
                className={`${isElegant && imageAtTop ? 'object-contain' : 'object-cover'} ${imageAtTop ? 'w-full aspect-[4/3]' : (isGrid ? 'w-full aspect-square' : 'w-24 h-24')} ${darkMode ? 'bg-neutral-800' : (isElegant ? 'bg-transparent' : 'bg-neutral-50')} transition-transform duration-500 hover:scale-105`} 
                style={{ 
                  borderRadius: imageAtTop ? (isElegant ? '0' : '0') : `${borderRadius * 0.5}px` 
                }}
              />
              
              {/* Badges like in image */}
              {imageAtTop && (
                <div className="absolute top-4 right-4 flex gap-2 translate-x-1/4 group-hover:translate-x-0 transition-transform">
                  <div className="bg-white/90 backdrop-blur-sm p-1.5 rounded-full shadow-sm text-green-600">
                    <Leaf size={14} fill="currentColor" />
                  </div>
                  {isElegant && (
                    <div className="bg-white/90 backdrop-blur-sm p-1.5 rounded-full shadow-sm text-orange-500">
                      <Flame size={14} fill="currentColor" />
                    </div>
                  )}
                </div>
              )}

              {!isAvailable && (
                <div className={`absolute inset-0 flex items-center justify-center ${darkMode ? 'bg-black/70' : 'bg-white/70'}`} style={{ borderRadius: imageAtTop ? '0' : `${borderRadius * 0.5}px` }}>
                   <span className="text-[10px] font-black text-red-600 bg-red-50 px-2 py-1 rounded-full uppercase">نفذت</span>
                </div>
              )}
            </div>
          )}
          {!isGrid && !imageAtTop && (
            <div className="font-black" style={{ color: textColor, fontSize: `18px` }}>
              {Number(displayPrice) || 0} <span className="text-[10px] font-bold text-neutral-400">{safeText(theme.currency) || 'ج.م'}</span>
            </div>
          )}
        </div>
        
        {/* Product Details */}
        <div className={`flex-1 min-w-0 flex flex-col px-5 pb-5 ${(isGrid || imageAtTop) && !isSunset ? 'text-center' : (lang === 'en' ? 'text-left' : 'text-right')}`}>
          <div className={`${imageAtTop && !isSunset ? 'mt-4 text-center' : 'mt-4'}`}>
            <h4 
              className={`${isElegant ? 'font-black' : 'font-bold'} leading-tight mb-1 ${isElegant && !isSunset ? 'text-center w-full' : ''}`} 
              style={{ 
                 color: textColor, 
                 fontSize: isGrid ? '15px' : (imageAtTop ? '22px' : '18px'),
                 fontFamily: theme.fontFamily
              }}
            >
              {safeText(product.nameAr || product.name)}
            </h4>
            
            {theme.showDescription !== false && (imageAtTop || !isGrid) && (
              <p className={`text-[12px] mb-4 opacity-70 line-clamp-2 ${isElegant ? 'text-center' : ''}`} style={{ color: mutedText }}>
                {safeText(product.descriptionAr || product.descriptionEn || product.description || 'وصف شهي لهذا الطبق المميز بنكهاته الفريدة')}
              </p>
            )}
            
            {(isGrid || imageAtTop || isSunset) && (
               <div className={`flex items-center justify-between mt-auto pt-4 ${isElegant ? 'flex-row-reverse' : ''}`}>
                  <div className="font-black" style={{ color: isElegant ? '#000000' : textColor, fontSize: (imageAtTop || isSunset) ? '22px' : '16px' }}>
                    {Number(displayPrice) || 0} <span className="text-[10px] font-bold text-neutral-400">{safeText(theme.currency) || 'ج.م'}</span>
                  </div>
                  
                  {isAvailable && enableCart && (
                    <div className="flex items-center gap-2">
                       {currentQty > 0 && !hasSizes && (
                         <button 
                            onClick={(e) => { e.stopPropagation(); onUpdateQty(null, -1); }}
                            className="w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-300 hover:scale-110 active:scale-95"
                            style={{ borderColor: primaryColor, color: primaryColor, backgroundColor: 'white' }}
                         >
                           <Minus size={18} strokeWidth={3} />
                         </button>
                       )}
                       <button 
                         onClick={(e) => { e.stopPropagation(); (hasSizes || isElegant) ? (onViewDetails && onViewDetails(product)) : onUpdateQty(null, 1); }}
                         style={{ backgroundColor: primaryColor }}
                         className={`px-7 h-11 flex items-center justify-center rounded-full text-white font-black text-[13px] shadow-lg active:scale-95 transition-all gap-2`}
                       >
                         {hasSizes || isElegant ? (lang === 'en' ? 'View Options' : 'عرض الخيارات') : (lang === 'en' ? 'Add' : 'إضافة')}
                         {currentQty > 0 && !hasSizes && (
                           <div className="w-5 h-5 bg-white rounded-full flex items-center justify-center text-[10px] font-black" style={{ color: primaryColor }}>
                             {currentQty}
                           </div>
                         )}
                       </button>
                    </div>
                  )}
               </div>
            )}
          </div>
          
          {/* Quantity Controls - Only if not using the above Elegant button or if it's grid */}
          {!imageAtTop && !isSunset && (
             <div className={`flex ${isGrid ? 'justify-center' : 'justify-end'} mt-4`}>
                {!hasSizes && isAvailable && enableCart ? (
                  <div className="flex items-center w-full">
                    {currentQty > 0 ? (
                      <div className={`flex items-center justify-between w-full p-1.5 rounded-full ${darkMode ? 'bg-white text-neutral-900 shadow-xl' : 'bg-neutral-900 text-white shadow-xl'}`}>
                        <button onClick={(e) => { e.stopPropagation(); onUpdateQty(null, -1); }} className="w-8 h-8 flex items-center justify-center hover:bg-black/5 rounded-full"><Minus size={14} strokeWidth={isElegant ? 4 : 2} /></button>
                        <span className={`text-sm ${isElegant ? 'font-black' : 'font-bold'}`}>{currentQty}</span>
                        <button onClick={(e) => { e.stopPropagation(); onUpdateQty(null, 1); }} className="w-8 h-8 flex items-center justify-center hover:bg-black/5 rounded-full"><Plus size={14} strokeWidth={isElegant ? 4 : 2} /></button>
                      </div>
                    ) : (
                      <button 
                        onClick={(e) => { e.stopPropagation(); onUpdateQty(null, 1); }} 
                        style={{ backgroundColor: primaryColor }}
                        className={`w-full h-11 flex items-center justify-center gap-3 rounded-full shadow-lg text-white ${isElegant ? 'font-black' : 'font-bold'} text-sm hover:scale-[1.02] active:scale-95 transition-all`}
                      >
                        <Plus size={18} strokeWidth={isElegant ? 4 : 2} />
                        <span>إضافة للطلب</span>
                      </button>
                    )}
                  </div>
                ) : isAvailable && hasSizes ? (
                  <div className="w-full">
                     <button 
                       onClick={(e) => { e.stopPropagation(); onViewDetails && onViewDetails(product); }}
                       style={{ backgroundColor: primaryColor }}
                       className="w-full h-11 flex items-center justify-center rounded-full text-white font-black text-xs uppercase tracking-widest shadow-lg"
                     >
                       {enableCart ? 'عرض الخيارات' : (lang === 'en' ? 'View Details' : 'عرض التفاصيل')}
                     </button>
                  </div>
                ) : null}
              </div>
          )}
        </div>
      </div>
    )}

    {hasSizes && isAvailable && theme.showSizes !== false && !isElegant && !isClassic && (
        <div className={`mx-5 pb-5 mt-4 pt-4 border-t flex flex-col gap-4 ${darkMode ? 'border-white/5' : 'border-neutral-100'}`}>
           <div className="flex flex-wrap gap-2">
              {product.sizes.map((s: any) => (
                <button
                  key={s.id}
                  onClick={() => setSelectedSizeId(s.id)}
                  className={`px-4 py-2 rounded-xl text-[10px] font-black transition-all border ${selectedSizeId === s.id ? (darkMode ? 'bg-white text-neutral-900 border-white shadow-xl' : 'bg-neutral-900 text-white border-neutral-900 shadow-xl') : (darkMode ? 'bg-neutral-800 text-neutral-400 border-neutral-700' : 'bg-neutral-50 text-neutral-500 border-neutral-100 hover:bg-neutral-100')}`}
                  style={{ borderRadius: `${borderRadius * 0.75}px` }}
                >
                  {safeText(s.name)} <span className="opacity-50 mx-1">•</span> <span className={selectedSizeId === s.id ? 'text-inherit' : 'text-neutral-400'}>{safeText(s.price)}</span>
                </button>
              ))}
           </div>
           
           <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase text-neutral-400 tracking-wider">{enableCart ? (lang === 'en' ? 'Select Quantity' : 'حدد الكمية') : ''}</span>
              <div 
                className={`flex items-center gap-2 p-1 transition-all ${currentQty > 0 ? (darkMode ? 'bg-white text-neutral-900 shadow-xl' : 'bg-neutral-900 text-white shadow-xl') : (enableCart ? (darkMode ? 'bg-neutral-800 text-neutral-400' : 'bg-neutral-50 text-neutral-400 hover:bg-neutral-100') : 'hidden')}`}
                style={{ borderRadius: `${borderRadius}px` }}
              >
                {currentQty > 0 ? (
                  <>
                    <button 
                      onClick={() => onUpdateQty(selectedSize, -1)} 
                      className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-black/10 transition-colors"
                    >
                      <Minus size={14} strokeWidth={3} />
                    </button>
                    <span className="text-xs font-black min-w-[12px] text-center">{String(currentQty)}</span>
                    <button 
                      onClick={() => onUpdateQty(selectedSize, 1)} 
                      className={`w-8 h-8 flex items-center justify-center rounded-full shadow-sm ${darkMode ? 'bg-neutral-900 text-white' : 'bg-white text-neutral-900'}`}
                    >
                      <Plus size={14} strokeWidth={3} />
                    </button>
                  </>
                ) : enableCart ? (
                  <button 
                    onClick={() => onUpdateQty(selectedSize, 1)} 
                    style={{ 
                      backgroundColor: theme.buttonStyle === 'outline' ? 'transparent' : (theme.buttonColor || primaryColor), 
                      border: theme.buttonStyle === 'outline' ? `2px solid ${primaryColor}` : 'none',
                      color: theme.buttonStyle === 'outline' ? primaryColor : 'white'
                    }}
                    className="h-10 px-6 flex items-center gap-2 rounded-full shadow-lg hover:scale-105 active:scale-95 transition-all"
                  >
                    <span className="text-xs font-black uppercase tracking-wider whitespace-nowrap">إضافة للسلة</span>
                    <Plus size={16} strokeWidth={3} />
                  </button>
                ) : null}
              </div>
           </div>
        </div>
      )}
    </div>
  );
};
