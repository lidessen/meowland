import { createContext, type PartDescriptor } from "meowjsx";

/** The preset that owns a projected Dialog root, consumed once per dialog. */
export const dialogAgentOwner = createContext<PartDescriptor | undefined>(undefined);
