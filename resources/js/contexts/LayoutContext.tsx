import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { setCookie, getCookie, isDemoMode, getSeparateThemeCookies, saveSeparateThemeCookies } from '@/utils/cookie-utils';

export type LayoutPosition = 'left' | 'right';

type LayoutContextType = {
    position: LayoutPosition;
    effectivePosition: LayoutPosition;
    updatePosition: (val: LayoutPosition) => void;
    saveLayoutPosition: () => void;
    isRtl: boolean;
};

const LayoutContext = createContext<LayoutContextType | undefined>(undefined);

export const LayoutProvider = ({ children }: { children: ReactNode }) => {
    const [position, setPosition] = useState<LayoutPosition>(() => {
        const globalSettings = (window as any).page?.props?.globalSettings;
        let storedPosition = globalSettings?.layoutDirection;
        
        // Override with cookie in demo mode
        if (isDemoMode()) {
            try {
                const separateSettings = getSeparateThemeCookies();
                if (separateSettings.layoutDirection) {
                    storedPosition = separateSettings.layoutDirection;
                }
            } catch (error) {
                // Use global settings fallback
            }
        }
        
        if (storedPosition === 'left' || storedPosition === 'right') {
            return storedPosition;
        }
        return 'left';
    });
    const [isRtl, setIsRtl] = useState<boolean>(false);

    useEffect(() => {
        const initializePosition = () => {
            let storedPosition: LayoutPosition | null = null;

            if (isDemoMode()) {
                const separateSettings = getSeparateThemeCookies();
                storedPosition = separateSettings.layoutDirection || null;
            } else {
                const globalSettings = (window as any).page?.props?.globalSettings;
                storedPosition = globalSettings?.layoutDirection as LayoutPosition;
            }

            if (storedPosition === 'left' || storedPosition === 'right') {
                setPosition(storedPosition);
            }
        };

        initializePosition();
        
        // Check if the document is in RTL mode
        const checkRtl = () => {
            const rtl = document.documentElement.dir === 'rtl';
            setIsRtl(rtl);
        };
        
        // Initial check
        checkRtl();
        
        // Set up a mutation observer to detect changes to the dir attribute
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.attributeName === 'dir') {
                    checkRtl();
                }
            });
        });
        
        observer.observe(document.documentElement, { attributes: true });
        
        return () => observer.disconnect();
    }, []);

    const updatePosition = (val: LayoutPosition) => {
        setPosition(val);
    };

    const saveLayoutPosition = () => {
        if (isDemoMode()) {
            saveSeparateThemeCookies({ layoutDirection: position });
        }
    };
    
    // Calculate effective position based on RTL mode
    const effectivePosition: LayoutPosition = isRtl ? 
        (position === 'left' ? 'right' : 'left') : 
        position;

    return <LayoutContext.Provider value={{ position, effectivePosition, updatePosition, saveLayoutPosition, isRtl }}>{children}</LayoutContext.Provider>;
};

export const useLayout = () => {
    const context = useContext(LayoutContext);
    if (!context) throw new Error('useLayout must be used within LayoutProvider');
    return context;
};
