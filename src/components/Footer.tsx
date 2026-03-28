import React from 'react';

export default function Footer() {
  return (
    <footer className="w-full py-8 flex flex-col items-center justify-center gap-2 mt-auto">
      <p className="text-[10px] tracking-[0.2em] font-sans font-bold text-gray-500 uppercase">
        DESENVOLVIDO POR
      </p>
      <a 
        href="https://www.easybyzcreator.com" 
        target="_blank" 
        rel="noopener noreferrer"
        className="transition-transform hover:scale-105"
      >
        <img 
          src="https://i.ibb.co/Xf0T4snH/patitour-2026-01-27-T112542-860.png" 
          alt="EasyByz Logo" 
          className="h-24 object-contain"
          referrerPolicy="no-referrer"
        />
      </a>
    </footer>
  );
}
