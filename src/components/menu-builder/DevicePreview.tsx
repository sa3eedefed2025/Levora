import React, { useState } from 'react';
import { Smartphone, Tablet, Monitor, RefreshCcw, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function DevicePreview({ slug, theme, menu, offers, viewMode, setViewMode }: { 
  slug: string, 
  theme?: any, 
  menu?: any,
  offers?: any,
  viewMode: 'preview' | 'split' | 'editor',
  setViewMode: (mode: 'preview' | 'split' | 'editor') => void
}) {
  const [device, setDevice] = useState<"mobile" | "tablet" | "desktop">("mobile");
  const [refreshKey, setRefreshKey] = useState(0);

  const iframeRef = React.useRef<HTMLIFrameElement>(null);
  
  const safeSlug = String(slug || '');
  const previewUrl = window.location.origin + `/menu/${safeSlug}?preview=true&t=${refreshKey}`;

  React.useEffect(() => {
    if (iframeRef.current && iframeRef.current.contentWindow) {
      const data = {
        type: 'PREVIEW_UPDATE',
        theme: theme,
        menu: menu,
        offers: offers
      };
      iframeRef.current.contentWindow.postMessage(data, '*');
    }
  }, [theme, menu, offers, refreshKey]);

  const getWidth = () => {
    if (device === "mobile") return 375;
    if (device === "tablet") return 768;
    return "100%";
  };

  const handleRefresh = () => setRefreshKey(prev => prev + 1);

  const handleIframeLoad = () => {
    if (iframeRef.current && iframeRef.current.contentWindow) {
      iframeRef.current.contentWindow.postMessage({
        type: 'PREVIEW_UPDATE',
        theme: theme,
        menu: menu,
        offers: offers
      }, '*');
    }
  };

  return (
    <div className="bg-neutral-50 h-full flex flex-col overflow-hidden">
      {/* SaaS Toolbar */}
      <div className="bg-white border-b border-neutral-200 px-6 py-3 flex items-center justify-between z-10">
        <div className="flex items-center gap-4">
          <div className="flex bg-neutral-100 p-1 rounded-xl">
            {[
              { key: "mobile", icon: Smartphone },
              { key: "tablet", icon: Tablet },
              { key: "desktop", icon: Monitor },
            ].map((d) => (
              <button
                key={d.key}
                onClick={(e) => {
                  e.stopPropagation(); // Prevent trigger editor expand
                  setDevice(d.key as any);
                }}
                className={`p-2 rounded-lg transition-all duration-200 ${
                  device === d.key 
                    ? "bg-white text-neutral-900 shadow-sm ring-1 ring-neutral-200" 
                    : "text-neutral-400 hover:text-neutral-600"
                }`}
                title={d.key}
              >
                <d.icon size={18} />
              </button>
            ))}
          </div>
          
          <div className="h-4 w-[1px] bg-neutral-200" />
          
          <button 
            onClick={(e) => {
              e.stopPropagation();
              handleRefresh();
            }}
            className="p-2 text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 rounded-lg transition-all"
          >
            <RefreshCcw size={18} />
          </button>
        </div>

        <div className="flex items-center gap-1 bg-neutral-100 p-1 rounded-xl">
           {[
             { id: 'preview', label: 'المعاينه' },
             { id: 'split', label: 'التقسيم' },
             { id: 'editor', label: 'التعديل' }
           ].map((mode) => (
             <button
               key={mode.id}
               onClick={(e) => {
                 e.stopPropagation();
                 setViewMode(mode.id as any);
               }}
               className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all ${
                 viewMode === mode.id 
                   ? 'bg-white text-neutral-900 shadow-sm' 
                   : 'text-neutral-400 hover:text-neutral-600'
               }`}
             >
               {mode.label}
             </button>
           ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[10px] font-black uppercase text-neutral-300 tracking-widest">المعاينة الحية</span>
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
        </div>
      </div>

      {/* Workspace Area */}
      <div className="flex-1 overflow-auto bg-neutral-50 p-8 flex justify-center items-start">
        <motion.div 
          layout
          initial={false}
          style={{ width: getWidth() }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          className="bg-white rounded-3xl shadow-[0_32px_64px_-12px_rgba(0,0,0,0.14)] border border-neutral-200 overflow-hidden relative"
        >
          {/* Browser-like Header */}
          <div className="bg-neutral-50 border-b border-neutral-100 px-4 py-2.5 flex items-center gap-2">
            <div className="flex gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-neutral-200" />
              <div className="w-2.5 h-2.5 rounded-full bg-neutral-200" />
              <div className="w-2.5 h-2.5 rounded-full bg-neutral-200" />
            </div>
            <div className="flex-1 mx-4">
              <div className="bg-white border border-neutral-200 rounded-md py-1 px-3 text-[10px] text-neutral-400 truncate text-center">
                restoflow.app/menu/{slug}
              </div>
            </div>
          </div>

          <div className="relative aspect-[9/16] sm:aspect-auto sm:h-[760px]">
            <iframe 
              ref={iframeRef}
              key={previewUrl} 
              src={previewUrl} 
              onLoad={handleIframeLoad}
              className="w-full h-full border-0" 
            />
          </div>
        </motion.div>
      </div>
    </div>
  );
}
