import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

// jsdom has no layout or scrolling.
window.scrollTo = () => {}

// Image previews: jsdom cannot make object URLs for files.
URL.createObjectURL = () => 'blob:test-preview'
URL.revokeObjectURL = () => {}
