import React from 'react';

interface LogoProps {
  className?: string;
  size?: number;
  showText?: boolean;
}

export const JhomofitLogo: React.FC<LogoProps> = ({ className = '', size = 36, showText = true }) => {
  return (
    <div className={`flex items-center gap-3 select-none ${className}`}>
      <div
        className="flex items-center justify-center rounded-xl bg-[#FF5722] text-white font-black italic shadow-lg shadow-[#FF5722]/30 transition-transform hover:scale-105"
        style={{ width: size, height: size, fontSize: size * 0.45 }}
      >
        JF
      </div>
      {showText && (
        <div className="flex flex-col">
          <span className="font-black tracking-wider text-lg bg-gradient-to-r from-white via-zinc-200 to-zinc-400 bg-clip-text text-transparent italic">
            JHOMOFIT
          </span>
          <span className="text-[10px] uppercase tracking-widest text-[#FF5722] font-semibold -mt-1">
            Studio & Performance
          </span>
        </div>
      )}
    </div>
  );
};
