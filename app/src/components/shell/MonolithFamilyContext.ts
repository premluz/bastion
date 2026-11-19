import { createContext, useContext } from 'react';
import type { MaterialFamily } from '@bastion/monolith';

/** The material the app's cubes are made of, set once by the shell (MobileFrame); undefined keeps the calibrated stone. */
export const MonolithFamilyContext = createContext<MaterialFamily | undefined>(undefined);
export const useMonolithFamily = () => useContext(MonolithFamilyContext);
