import { createContext, useContext, useState, useCallback, ReactNode } from 'react';

export type ContentTypeTab = 'home' | 'audiobook' | 'novel';

interface ActiveContentTypeContextValue {
  activeContentType: ContentTypeTab | null;
  setActiveContentType: (type: ContentTypeTab | null) => void;
}

const ActiveContentTypeContext = createContext<ActiveContentTypeContextValue | null>(null);

export const ActiveContentTypeProvider = ({ children }: { children: ReactNode }) => {
  const [activeContentType, setActiveContentTypeState] = useState<ContentTypeTab | null>(null);

  const setActiveContentType = useCallback((type: ContentTypeTab | null) => {
    setActiveContentTypeState(type);
  }, []);

  return (
    <ActiveContentTypeContext.Provider value={{ activeContentType, setActiveContentType }}>
      {children}
    </ActiveContentTypeContext.Provider>
  );
};

export const useActiveContentType = () => {
  const context = useContext(ActiveContentTypeContext);
  return context;
};
