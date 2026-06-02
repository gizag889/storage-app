import React, { createContext, useContext, useState, useRef, ReactNode } from 'react';
import { LayoutRectangle } from 'react-native';

export type FolderLayout = {
  id: string;
  layout: LayoutRectangle;
  absoluteY: number;
};

interface DnDContextType {
  folderLayouts: React.MutableRefObject<Map<string, FolderLayout>>;
  registerFolderLayout: (id: string, layout: LayoutRectangle, absoluteY: number) => void;
  unregisterFolderLayout: (id: string) => void;
  activeFolderId: string | null;
  setActiveFolderId: (id: string | null) => void;
  scrollY: React.MutableRefObject<number>;
}

const DnDContext = createContext<DnDContextType | null>(null);

export function DnDProvider({ children }: { children: ReactNode }) {
  const folderLayouts = useRef<Map<string, FolderLayout>>(new Map());
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const scrollY = useRef<number>(0);

  const registerFolderLayout = (id: string, layout: LayoutRectangle, absoluteY: number) => {
    folderLayouts.current.set(id, { id, layout, absoluteY });
  };

  const unregisterFolderLayout = (id: string) => {
    folderLayouts.current.delete(id);
  };

  return (
    <DnDContext.Provider 
      value={{ 
        folderLayouts, 
        registerFolderLayout, 
        unregisterFolderLayout,
        activeFolderId,
        setActiveFolderId,
        scrollY,
      }}
    >
      {children}
    </DnDContext.Provider>
  );
}

export function useDnD() {
  const context = useContext(DnDContext);
  if (!context) {
    throw new Error('useDnD must be used within a DnDProvider');
  }
  return context;
}
