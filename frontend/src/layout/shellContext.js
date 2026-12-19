import { createContext, useContext } from 'react'

/** { asideNode }: the element the right panel renders into (null until mounted). */
export const ShellContext = createContext({ asideNode: null })

export const useShell = () => useContext(ShellContext)
