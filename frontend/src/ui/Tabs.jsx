import { useRef } from 'react'
import { cn } from './cn'

/**
 * Accessible tabs: arrow keys, Home and End move between tabs.
 * tabs = [{ value, label, count? }]. Render the active panel with <TabPanel tabsId={id} value={value}>,
 * using the same `id` as the Tabs so the tab and panel point at each other.
 */
export const Tabs = ({ id, tabs, value, onChange, label, className }) => {
  const refs = useRef([])
  const index = tabs.findIndex((tab) => tab.value === value)

  const onKeyDown = (event) => {
    const last = tabs.length - 1
    const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: last }[event.key]
    if (next === undefined) return
    event.preventDefault()
    const target = (next + tabs.length) % tabs.length
    onChange(tabs[target].value)
    refs.current[target]?.focus()
  }

  return (
    <div role='tablist' aria-label={label} onKeyDown={onKeyDown}
      className={cn('inline-flex gap-1 rounded-xl bg-surface-2 p-1', className)}>
      {tabs.map((tab, i) => {
        const selected = tab.value === value
        return (
          <button key={tab.value} ref={(el) => { refs.current[i] = el }} type='button' role='tab'
            id={`${id}-tab-${tab.value}`} aria-selected={selected} aria-controls={`${id}-panel-${tab.value}`}
            tabIndex={selected ? 0 : -1} onClick={() => onChange(tab.value)}
            className={cn(
              'inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors',
              selected ? 'bg-surface text-ink shadow-card' : 'text-muted hover:text-ink',
            )}>
            {tab.label}
            {tab.count != null && <span className='text-xs tabular-nums text-muted'>{tab.count}</span>}
          </button>
        )
      })}
    </div>
  )
}

export const TabPanel = ({ tabsId, value, className, ...props }) => (
  <div role='tabpanel' id={`${tabsId}-panel-${value}`} aria-labelledby={`${tabsId}-tab-${value}`} tabIndex={0}
    {...props} className={className} />
)
