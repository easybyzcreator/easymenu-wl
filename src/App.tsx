import React, { useState, useEffect } from 'react';
import Menu from './components/Menu';
import Admin from './components/Admin';
import Footer from './components/Footer';
import { db } from './firebase';
import { doc, onSnapshot } from 'firebase/firestore';
import { Settings } from './types';

export default function App() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [settings, setSettings] = useState<Settings | null>(null);

  useEffect(() => {
    // Check URL for admin path
    const path = window.location.pathname;
    if (path === '/admin') {
      setIsAdmin(true);
    }

    // Load settings for global styles
    const unsub = onSnapshot(doc(db, 'configuracoes', 'geral'), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data() as Settings;
        setSettings(data);

        // Dynamic PWA Manifest and Meta Tags
        if (data) {
          // Update Page Title
          if (data.brandName) {
            document.title = data.brandName;
          }

          // Update Theme Color
          const themeColorMeta = document.getElementById('theme-color');
          if (themeColorMeta) {
            themeColorMeta.setAttribute('content', data.primaryColor || '#865d39');
          }
        }
      }
    });

    return () => unsub();
  }, []);

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden">
      {/* Background Image */}
      <div 
        className="fixed inset-0 z-[-2] bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: 'url("https://i.ibb.co/zTCq7xJr/emi.png")' }}
      />
      
      {/* Glass Overlay */}
      <div className="fixed inset-0 z-[-1] glass pointer-events-none" />

      {/* Content */}
      <div className="relative z-0 flex flex-col min-h-screen">
        {isAdmin ? <Admin /> : <Menu />}
        <Footer />
      </div>
    </div>
  );
}
