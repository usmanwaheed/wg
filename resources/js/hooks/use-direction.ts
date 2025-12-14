import { useEffect } from 'react';
import { getCookie, isDemoMode } from '@/utils/cookie-utils';

/**
 * Custom hook to handle RTL/LTR direction dynamically
 * 
 * Rules:
 * - Demo mode: Get direction from cookies (layoutPosition)
 * - Normal mode: Get direction from globalSettings (layoutDirection)
 * - Maps 'right' to 'rtl' and 'left' to 'ltr'
 */
export function useDirection(globalSettings?: any) {
  useEffect(() => {
    const isDemo = isDemoMode();
    let storedPosition = 'left';

    if (isDemo) {
      // In demo mode, use cookies
      const stored = getCookie('layoutPosition');
      if (stored === 'left' || stored === 'right') {
        storedPosition = stored;
      }
    } else {
      // In normal mode, get from database via globalSettings
      const stored = globalSettings?.layoutDirection;
      if (stored === 'left' || stored === 'right') {
        storedPosition = stored;
      }
    }

    const dir = storedPosition === 'right' ? 'rtl' : 'ltr';
    document.documentElement.dir = dir;
    document.documentElement.setAttribute('dir', dir);

    // Ensure the attribute is set correctly
    setTimeout(() => {
      const actualDir = document.documentElement.getAttribute('dir');
      if (actualDir !== dir) {
        document.documentElement.dir = dir;
        document.documentElement.setAttribute('dir', dir);
      }
    }, 1);
  }, [globalSettings]);
}