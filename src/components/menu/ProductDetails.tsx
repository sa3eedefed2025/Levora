import React, { useState } from 'react';
import { ChevronRight, ShoppingBag, Home, Minus, Plus, Star, Flame, Leaf, ArrowRight, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { safeText } from '../../lib/render';

interface ProductDetailsProps {
  product: any;
  isOpen: boolean;
  onClose: () => void;
  onAddToCart: (size: any | null, qty: number) => void;
  theme: any;
  currentQtyInCart?: number;
}

export default function ProductDetails({ product, isOpen, onClose, onAddToCart, theme, currentQtyInCart = 0 }: ProductDetailsProps) {
  const [qty, setQty] = useState(1);
  const [selectedSize, setSelectedSize] = useState<any>(product.sizes?.[0] || null);
  
  const primaryColor = theme.primary || '#9B2226';
  const borderRadius = theme.borderRadius || 24;
  const isElegant = theme.id === 'elegant';
  const lang = theme.lang || 'ar';
  const isRtl = lang === 'ar';
  const enableCart = theme.enableCart !== false;

  if (!isOpen) return null;

  const basePrice = Number(product.basePrice || product.price) || 0;
  const sizePrice = Number(selectedSize?.price) || 0;
  const displayPrice = basePrice + sizePrice;

  return (
    <AnimatePresence>
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-6"
        dir={isRtl ? 'rtl' : 'ltr'}
        onClick={onClose}
      >
        <motion.div
           initial={{ y: "100%", opacity: 0 }}
           animate={{ y: 0, opacity: 1 }}
           exit={{ y: "100%", opacity: 0 }}
           transition={{ type: "spring", damping: 25, stiffness: 300 }}
           onClick={(e) => e.stopPropagation()}
           className="w-full max-w-3xl bg-white sm:rounded-[24px] rounded-t-[32px] flex flex-col overflow-hidden max-h-[92vh] sm:max-h-[85vh] shadow-2xl relative"
        >
          {/* Header Navigation */}
          <div className="absolute top-4 right-4 left-4 flex items-center justify-between z-20 pointer-events-none">
            <div className={`flex items-center gap-3 pointer-events-auto ${isRtl ? 'flex-row' : 'flex-row-reverse'}`}>
               <button type="button" className="w-10 h-10 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center shadow-lg text-neutral-900 border border-neutral-100 hover:scale-105 active:scale-95 transition-all">
                 <ShoppingBag size={18} />
                 {currentQtyInCart > 0 && (
                   <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-600 text-white text-[10px] flex items-center justify-center rounded-full font-bold shadow-sm">
                     {currentQtyInCart}
                   </span>
                 )}
               </button>
            </div>
            <button type="button" onClick={onClose} className="w-10 h-10 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center shadow-lg pointer-events-auto text-neutral-900 border border-neutral-100 hover:scale-105 active:scale-95 transition-all">
              <X size={20} strokeWidth={2.5} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar flex flex-col">
            {/* Main Image Banner */}
            <div className="w-full relative flex-shrink-0 bg-[radial-gradient(circle_at_center,_white_0%,_#f8f8f8_100%)] p-6 sm:p-10 pt-16 border-b border-neutral-100">
               <img 
                src={product.image || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=1200"} 
                alt={safeText((isRtl ? product.nameAr : product.nameEn) || product.name)}
                className="w-full aspect-square sm:aspect-[4/3] object-contain drop-shadow-2xl max-w-sm mx-auto"
              />
            </div>

            <div className="p-6 sm:p-8 flex-1 flex flex-col" style={{ textAlign: isRtl ? 'right' : 'left' }}>
              <div className={`flex items-start justify-between mb-2 ${isRtl ? 'flex-row' : 'flex-row-reverse'}`}>
                 <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 tracking-tight leading-tight max-w-[70%]" style={{ fontFamily: theme.fontFamily }}>
                   {safeText((isRtl ? product.nameAr : product.nameEn) || product.name)}
                 </h1>
                 <div className="text-2xl sm:text-3xl font-black text-red-600 flex-shrink-0 mt-0.5">
                    {displayPrice.toFixed(2)} <span className="text-sm tracking-normal ml-1">{isRtl ? 'ج.م' : 'EGP'}</span>
                 </div>
              </div>

              {/* Ratings & Tags */}
              <div className={`flex items-center gap-3 mb-6 ${isRtl ? 'justify-end flex-row' : 'justify-start flex-row-reverse'}`}>
                <div className="flex items-center text-yellow-500 gap-0.5 bg-yellow-50 px-2 py-1 rounded-md border border-yellow-100">
                  <Star size={14} fill="currentColor" />
                  <span className="text-xs font-bold text-yellow-700 ml-1">4.8</span>
                </div>
                <div className="bg-neutral-100 text-neutral-600 px-2.5 py-1 rounded-md text-xs font-bold">
                  {isRtl ? 'الأكثر مبيعا' : 'Best Seller'}
                </div>
              </div>

              <p className="text-neutral-500 text-sm leading-relaxed mb-8 sm:text-base">
                {safeText((isRtl ? product.descriptionAr : product.descriptionEn) || product.description || (isRtl ? 'شوربة لسان العصفور التقليدية، مطهية في مرق دجاج متبل بعناية، خفيفة، لذيذة، ومناسبة لكل الأعمار.' : 'Traditional Orzo soup, cooked in a carefully seasoned chicken broth, light, delicious, and suitable for all ages.'))}
              </p>

              {/* Product Variants / Sizes */}
              {product.sizes && product.sizes.length > 0 && (
                <div className="space-y-4 mb-6">
                  <h3 className="text-lg font-black text-neutral-900 border-b border-neutral-100 pb-2">{isRtl ? 'اختر الحجم' : 'Select Size'}</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {product.sizes.map((size: any) => (
                      <button 
                        type="button"
                        key={size.id}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setSelectedSize(selectedSize?.id === size.id ? null : size);
                        }}
                        className={`group relative flex items-center p-3 rounded-2xl border-2 transition-all duration-300 outline-none text-right ${isRtl ? 'flex-row' : 'flex-row-reverse'} ${
                          selectedSize?.id === size.id ? 'border-neutral-900 bg-neutral-900/5 shadow-md' : 'border-neutral-100 bg-white hover:border-neutral-300 hover:shadow-sm'
                        }`}
                      >
                        {/* Smart Image Wrapper Container */}
                        <div 
                          className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 bg-neutral-50 rounded-xl border border-neutral-100 flex items-center justify-center p-1.5 relative overflow-hidden"
                        >
                           <img 
                            src={product.image || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=200"} 
                            className={`w-full h-full object-contain drop-shadow-sm transition-transform duration-300 ${selectedSize?.id === size.id ? 'scale-110' : 'scale-100 group-hover:scale-105'}`}
                            loading="lazy"
                            draggable={false}
                          />
                        </div>
                        
                        <div className={`flex flex-col flex-1 ${isRtl ? 'mr-4 text-right' : 'ml-4 text-left'}`}>
                           <span className={`text-base font-black ${selectedSize?.id === size.id ? 'text-neutral-900' : 'text-neutral-700 group-hover:text-neutral-900'}`}>
                             {safeText((isRtl ? size.nameAr : size.nameEn) || size.name)}
                           </span>
                           <span className={`text-sm font-bold mt-0.5 ${selectedSize?.id === size.id ? 'text-red-600' : 'text-neutral-500'}`}>
                             {(basePrice + (Number(size.price) || 0)).toFixed(2)} <span className="text-[10px]">{isRtl ? 'ج.م' : 'EGP'}</span>
                           </span>
                        </div>

                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ml-2 transition-colors ${
                          selectedSize?.id === size.id ? 'border-neutral-900 bg-neutral-900' : 'border-neutral-300 bg-neutral-50'
                        }`}>
                          <motion.div 
                            initial={false}
                            animate={{ scale: selectedSize?.id === size.id ? 1 : 0 }}
                            className="w-2.5 h-2.5 bg-white rounded-full" 
                          />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Footer Action Bar */}
          {enableCart && (
            <div className={`p-4 sm:p-6 bg-white border-t border-neutral-100 flex items-center gap-4 relative z-20 ${isRtl ? 'flex-row' : 'flex-row-reverse'} shadow-[0_-10px_40px_rgba(0,0,0,0.05)]`}>
              <button 
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onAddToCart(selectedSize, qty);
                  onClose();
                }}
                className={`flex-1 h-14 sm:h-16 rounded-[18px] text-white font-black text-base sm:text-lg shadow-xl active:scale-[0.98] transition-transform flex items-center justify-center gap-2`}
                style={{ backgroundColor: primaryColor }}
              >
                <span>{isRtl ? 'أضف إلى الطلب' : 'Add to Order'}</span>
                <span className="opacity-60 text-sm font-medium mx-1">•</span>
                <span>{((displayPrice) * qty).toFixed(2)} {isRtl ? 'ج.م' : 'EGP'}</span>
              </button>
              
              <div className={`flex items-center bg-neutral-100 rounded-[18px] p-1.5 shrink-0 h-14 sm:h-16 ${isRtl ? 'flex-row' : 'flex-row-reverse'}`}>
                 <button 
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setQty(qty + 1); }}
                  className="w-10 sm:w-12 h-full flex items-center justify-center text-neutral-900 bg-white rounded-xl shadow-sm font-bold active:scale-95 transition-transform"
                 >
                   <Plus size={20} strokeWidth={2.5} />
                 </button>
                 <span className="w-10 sm:w-12 text-center font-black text-lg">{qty}</span>
                 <button 
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setQty(Math.max(1, qty - 1)); }}
                  className="w-10 sm:w-12 h-full flex items-center justify-center text-neutral-900 bg-white rounded-xl shadow-sm font-bold active:scale-95 transition-transform"
                 >
                   <Minus size={20} strokeWidth={2.5} />
                 </button>
              </div>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
