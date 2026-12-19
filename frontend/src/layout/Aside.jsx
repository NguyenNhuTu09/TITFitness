import { createPortal } from 'react-dom'
import { useShell } from './shellContext'

/**
 * Puts its children in the shell's right panel: a column beside the page on wide screens, below it on smaller ones.
 * Pages without an <Aside> get the full width.
 */
export const Aside = ({ children }) => {
  const { asideNode } = useShell()
  return asideNode ? createPortal(children, asideNode) : null
}
