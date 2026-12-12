import React, {createContext, useContext} from 'react';

/** Whether placeholder art shows its expected filename (turn off with the placeholderLabels prop). */
const Ctx = createContext(true);
export const LabelProvider: React.FC<{value: boolean; children: React.ReactNode}> = ({value, children}) => (
  <Ctx.Provider value={value}>{children}</Ctx.Provider>
);
export const useLabels = () => useContext(Ctx);
