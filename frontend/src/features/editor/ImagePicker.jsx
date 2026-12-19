import { useEffect, useRef, useState } from 'react'
import { ImagePlus, Link2, Loader2, Trash2, Upload } from 'lucide-react'

import { errorMessage } from '../../api/client'
import { mediaApi } from '../../api/endpoints'
import { fallbackTo } from '../../Components/Utils/images'
import { Button, Input, cn } from '../../ui'

const TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_BYTES = 5 * 1024 * 1024

/**
 * Picks an image: upload a file (shown at once from the device while it uploads) or paste a link.
 * `value` is the stored URL; `onBusy(true | false)` tells the form an upload is running so it can wait before saving.
 * `compact` is the small square used beside each step.
 */
export const ImagePicker = ({ value, onChange, onBusy, label, placeholder, compact = false }) => {
  const fileRef = useRef(null)
  const [localPreview, setLocalPreview] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [linking, setLinking] = useState(false)
  const [link, setLink] = useState('')
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => () => localPreview && URL.revokeObjectURL(localPreview), [localPreview])

  const upload = async (file) => {
    if (!file) return
    if (!TYPES.includes(file.type)) return setError('Chỉ nhận ảnh JPEG, PNG hoặc WebP.')
    if (file.size > MAX_BYTES) return setError('Ảnh lớn hơn 5 MB, hãy chọn ảnh nhỏ hơn.')
    setError(null)
    setLocalPreview(URL.createObjectURL(file))
    setUploading(true)
    onBusy?.(true)
    try {
      onChange(await mediaApi.uploadImage(file))
    } catch (err) {
      setError(errorMessage(err, 'Không tải được ảnh lên'))
    } finally {
      setLocalPreview(null)
      setUploading(false)
      onBusy?.(false)
    }
  }

  const applyLink = () => {
    const url = link.trim()
    if (!/^https?:\/\/\S+$/i.test(url)) return setError('Liên kết phải bắt đầu bằng http:// hoặc https://')
    setError(null)
    onChange(url)
    setLinking(false)
    setLink('')
  }

  const onDrop = (event) => {
    event.preventDefault()
    setDragging(false)
    upload(event.dataTransfer.files?.[0])
  }

  const shown = localPreview || value
  const pick = () => fileRef.current?.click()

  const frame = (
    <div
      onDragOver={(event) => { event.preventDefault(); setDragging(true) }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      className={cn(
        'relative overflow-hidden rounded-xl bg-surface-2',
        compact ? 'size-20 shrink-0' : 'aspect-[16/9] max-h-72 w-full',
        !shown && 'border-2 border-dashed border-line',
        dragging && 'border-2 border-dashed border-accent-strong bg-accent/15',
      )}>
      {shown ? (
        <img src={shown} alt={label ? `Ảnh ${label.toLowerCase()}` : ''} onError={placeholder ? fallbackTo(placeholder) : undefined}
          className='size-full object-cover' />
      ) : (
        <button type='button' onClick={pick} aria-label={compact ? `Thêm ảnh ${label?.toLowerCase() ?? ''}`.trim() : undefined}
          className='flex size-full flex-col items-center justify-center gap-1 text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-accent-strong'>
          <ImagePlus className={compact ? 'size-5' : 'size-7'} aria-hidden />
          {!compact && (
            <>
              <span className='text-sm font-medium text-ink'>Kéo ảnh vào đây hoặc bấm để chọn</span>
              <span className='text-xs'>JPEG, PNG, WebP, tối đa 5 MB</span>
            </>
          )}
        </button>
      )}
      {uploading && (
        <div className='absolute inset-0 grid place-items-center bg-black/40 text-white' role='status'>
          <Loader2 className='size-6 animate-spin' aria-hidden />
          <span className='sr-only'>Đang tải ảnh lên</span>
        </div>
      )}
    </div>
  )

  const input = (
    <input ref={fileRef} type='file' accept={TYPES.join(',')} className='sr-only' tabIndex={-1}
      onChange={(event) => { upload(event.target.files?.[0]); event.target.value = '' }} />
  )

  if (compact) {
    return (
      <div className='flex flex-col items-center gap-1'>
        {frame}
        {input}
        {value && !uploading && (
          <div className='flex gap-1'>
            <Button variant='ghost' size='icon-sm' onClick={pick} aria-label='Đổi ảnh bước này'><Upload className='size-3.5' aria-hidden /></Button>
            <Button variant='ghost' size='icon-sm' className='text-danger' onClick={() => onChange('')} aria-label='Bỏ ảnh bước này'><Trash2 className='size-3.5' aria-hidden /></Button>
          </div>
        )}
        {error && <p role='alert' className='w-20 text-xs text-danger'>{error}</p>}
      </div>
    )
  }

  return (
    <div className='flex flex-col gap-2'>
      {label && <span className='text-sm font-medium text-ink'>{label}</span>}
      {frame}
      {input}
      <div className='flex flex-wrap gap-2'>
        <Button variant='secondary' size='sm' onClick={pick} disabled={uploading}>
          <Upload className='size-4' aria-hidden />{value ? 'Đổi ảnh' : 'Tải ảnh lên'}
        </Button>
        <Button variant='ghost' size='sm' onClick={() => setLinking((open) => !open)} aria-expanded={linking}>
          <Link2 className='size-4' aria-hidden />Dùng liên kết
        </Button>
        {value && !uploading && (
          <Button variant='ghost' size='sm' className='text-danger' onClick={() => onChange('')}>
            <Trash2 className='size-4' aria-hidden />Bỏ ảnh
          </Button>
        )}
      </div>
      {linking && (
        <div className='flex gap-2'>
          <Input type='url' inputMode='url' placeholder='https://…' aria-label='Liên kết ảnh' value={link} className='flex-1'
            onChange={(event) => setLink(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); applyLink() } }} />
          <Button variant='secondary' onClick={applyLink}>Dùng</Button>
        </div>
      )}
      {error && <p role='alert' className='text-sm text-danger'>{error}</p>}
    </div>
  )
}
