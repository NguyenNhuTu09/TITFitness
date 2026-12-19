import { Loader2 } from 'lucide-react'
import { useTakingLong } from '../../hooks/useTakingLong'
import { COLD_START_HINT } from '../../lib/wakeServer'

/** Full-area spinner; after a few seconds it explains that the demo server may be waking up. */
const Loading = ({ text = 'Đang tải' }) => {
  const slow = useTakingLong(true)
  return (
    <div role='status' className='flex min-h-[50dvh] flex-col items-center justify-center gap-3 p-6 text-center'>
      <Loader2 className='size-7 animate-spin text-accent-strong' aria-hidden />
      <p className='text-sm font-medium text-ink'>{text}</p>
      {slow && <p className='max-w-xs text-sm text-muted'>{COLD_START_HINT}</p>}
    </div>
  )
}
export default Loading
