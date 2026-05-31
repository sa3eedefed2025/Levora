import React from 'react';

interface LevoraLogoProps {
  className?: string;
  size?: number;
  showText?: boolean;
  textColorClass?: string;
  lang?: 'ar' | 'en';
}

export const LevoraLogo: React.FC<LevoraLogoProps> = ({ 
  className = '', 
  size = 40,
  showText = false,
  textColorClass = 'text-text-main',
  lang = 'en'
}) => {
  return (
    <div className={`flex items-center gap-3 select-none ${className}`} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      {/* 1:1 Square viewBox to ensure absolutely zero cropping or clipping */}
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="flex-shrink-0"
      >
        <defs>
          <linearGradient id="levoraGrad" x1="20" y1="20" x2="80" y2="80" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7F00FF" />
            <stop offset="50%" stopColor="#4361EE" />
            <stop offset="100%" stopColor="#00D2FF" />
          </linearGradient>
          <linearGradient id="linesGrad" x1="72" y1="50" x2="91" y2="50" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4361EE" />
            <stop offset="100%" stopColor="#00D2FF" />
          </linearGradient>
        </defs>

        {/* Outer circular C-loop */}
        <path
          d="M 62,31 A 23,23 0 1,0 62,69"
          stroke="url(#levoraGrad)"
          strokeWidth="6.5"
          strokeLinecap="round"
          fill="none"
        />

        {/* Inner L shape */}
        <path
          d="M 46,25 V 63 H 62"
          stroke="url(#levoraGrad)"
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />

        {/* Speed / motion lines on the right side */}
        <line x1="73" y1="41" x2="84" y2="41" stroke="url(#linesGrad)" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="76" y1="50" x2="89" y2="50" stroke="url(#linesGrad)" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="73" y1="59" x2="84" y2="59" stroke="url(#linesGrad)" strokeWidth="3.5" strokeLinecap="round" />
      </svg>

      {showText && (
        <div className="flex flex-col">
          <div className="flex items-baseline leading-none">
            {lang === 'ar' ? (
              <span className={`text-2xl font-black tracking-tight ${textColorClass} font-sans`}>ليفورا</span>
            ) : (
              <>
                <span className={`text-2xl font-black tracking-tight ${textColorClass}`}>Lev</span>
                <span className="text-2xl font-black bg-gradient-to-tr from-[#7F00FF] via-[#4361EE] to-[#00D2FF] bg-clip-text text-transparent">o</span>
                <span className={`text-2xl font-black tracking-tight ${textColorClass}`}>ra</span>
              </>
            )}
          </div>
          <span className="text-[7px] font-black tracking-[0.16em] text-text-muted mt-0.5 uppercase">
            {lang === 'ar' ? 'نظام تشغيل وإدارة المطاعم الذكي' : 'RESTAURANT OPERATING SYSTEM'}
          </span>
        </div>
      )}
    </div>
  );
};
