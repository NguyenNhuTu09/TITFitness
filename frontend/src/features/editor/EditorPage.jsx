import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, Lock } from 'lucide-react'

import { errorMessage } from '../../api/client'
import { useCatalogItem, usePrivacy, useSaveCatalogItem } from '../../api/queries'
import { useAuth } from '../../Context/useAuth'
import { Aside } from '../../layout/Aside'
import { Button, EmptyState, ErrorState, Skeleton, Stepper, VisibilityPicker, useToast } from '../../ui'
import { catalogConfig } from '../library/catalogConfig'
import { editorConfig } from './editorConfig'
import { ExerciseFields } from './ExerciseFields'
import { FoodFields } from './FoodFields'
import { PreviewCard } from './PreviewCard'
import { StepsEditor } from './StepsEditor'

const FIELDS = { food: FoodFields, exercise: ExerciseFields }

/** Asks before closing the tab while there are unsaved changes. */
const useLeaveWarning = (active) => {
  useEffect(() => {
    if (!active) return undefined
    const warn = (event) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [active])
}

/** The three-step form itself; `item` is the food or exercise being edited, or undefined when creating one. */
const EditorForm = ({ kind, item }) => {
  const catalog = catalogConfig[kind]
  const config = editorConfig[kind]
  const Fields = FIELDS[kind]
  const navigate = useNavigate()
  const toast = useToast()
  const save = useSaveCatalogItem(kind)
  const [form, setForm] = useState(() => (item ? config.fromItem(item) : config.empty()))
  const [step, setStep] = useState(0)
  const [uploads, setUploads] = useState(0)
  const [dirty, setDirty] = useState(false)
  const privacy = usePrivacy()
  // Who sees it: the item's own setting, or for a new one the default from Quyền riêng tư (until changed here).
  const [picked, setPicked] = useState(item?.visibility ?? null)
  const visibility = picked ?? privacy.data?.defaultVisibility[kind] ?? null
  const last = step === config.steps.length - 1
  const body = { ...config.toBody(form), ...(visibility ? { visibility } : {}) }
  const backTo = item ? `${catalog.path}?selected=${item.id}` : catalog.path

  useLeaveWarning(dirty && !save.isSuccess)

  const set = (changes) => {
    setForm((current) => ({ ...current, ...changes }))
    setDirty(true)
  }
  const onBusy = (busy) => setUploads((count) => count + (busy ? 1 : -1))

  const goTo = (next) => {
    setStep(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const submit = (event) => {
    event.preventDefault()
    if (!last) return goTo(step + 1)
    save.mutate({ id: item?.id, body }, {
      onSuccess: (saved) => {
        toast(item ? 'Đã lưu thay đổi' : `Đã đăng ${catalog.name(saved)}`)
        navigate(`${catalog.path}?selected=${saved.id}`)
      },
    })
  }

  return (
    <div className='mx-auto flex w-full max-w-2xl flex-col gap-6 p-4 sm:p-6 lg:p-8'>
      <Link to={backTo} className='inline-flex items-center gap-1.5 self-start text-sm text-muted no-underline hover:text-ink'>
        <ArrowLeft className='size-4' aria-hidden />{item ? catalog.name(item) : `Thư viện ${catalog.noun}`}
      </Link>
      <form onSubmit={submit} className='flex flex-col gap-6'>
        <Stepper steps={config.steps} step={step} onStep={goTo} />
        <div>
          <h1 className='text-2xl font-semibold tracking-tight text-ink sm:text-3xl'>{item ? config.titles.edit : config.titles.create}</h1>
          <p className='mt-1 text-sm text-muted'>{config.intros[step]}</p>
        </div>

        {last ? (
          <StepsEditor steps={form.steps} onChange={(steps) => set({ steps })} onBusy={onBusy}
            label={config.stepLabel} placeholder={config.stepPlaceholder} />
        ) : (
          <Fields step={step} form={form} set={set} config={config} onBusy={onBusy} />
        )}

        {last && (
          <VisibilityPicker label={`Ai được xem ${catalog.noun} này`} value={visibility}
            onChange={(value) => { setPicked(value); setDirty(true) }} />
        )}
        {last && visibility === 'FOLLOWERS' && (
          <p className='-mt-4 text-sm text-muted'>Chỉ người theo dõi bạn thấy, trên trang cá nhân của bạn; không hiện trong thư viện.</p>
        )}

        {save.isError && (
          <p role='alert' className='rounded-xl bg-danger-soft px-3 py-2 text-sm whitespace-pre-line text-danger'>{errorMessage(save.error)}</p>
        )}
        <div className='flex items-center justify-between gap-2 border-t border-line pt-4'>
          {step > 0 ? (
            <Button variant='ghost' onClick={() => goTo(step - 1)}><ArrowLeft className='size-4' aria-hidden />Quay lại</Button>
          ) : (
            <Button as={Link} to={backTo} variant='ghost'>Huỷ</Button>
          )}
          <Button type='submit' size='lg' loading={save.isPending} disabled={last && uploads > 0}>
            {last ? (item ? 'Lưu thay đổi' : `Đăng ${catalog.noun}`) : 'Tiếp tục'}
            {last ? <Check className='size-4' aria-hidden /> : <ArrowRight className='size-4' aria-hidden />}
          </Button>
        </div>
        {last && uploads > 0 && <p className='-mt-4 text-right text-sm text-muted' role='status'>Đang tải ảnh lên…</p>}
      </form>

      <Aside>
        <PreviewCard catalog={catalog} body={body} />
      </Aside>
    </div>
  )
}

/**
 * Create or edit a food or exercise: /app/menu/new, /app/menu/:id/edit, /app/exercises/new, /app/exercises/:id/edit.
 * Only the author or an admin can edit; the backend checks it too.
 */
const EditorPage = ({ kind }) => {
  const { id } = useParams()
  const { user } = useAuth()
  const catalog = catalogConfig[kind]
  const item = useCatalogItem(kind, id)

  if (!id) return <EditorForm kind={kind} />

  if (item.isPending) {
    return (
      <div className='mx-auto flex w-full max-w-2xl flex-col gap-4 p-4 sm:p-6 lg:p-8' aria-label='Đang tải'>
        <Skeleton className='h-2 w-full' />
        <Skeleton className='h-9 w-2/3' />
        <Skeleton className='h-64' />
      </div>
    )
  }
  if (item.isError) {
    return <div className='p-4 sm:p-6 lg:p-8'><ErrorState error={errorMessage(item.error)} onRetry={() => item.refetch()} /></div>
  }
  if (item.data.author?.id !== user.id && user.role !== 'Admin') {
    return (
      <div className='p-4 sm:p-6 lg:p-8'>
        <EmptyState icon={Lock} title={`Bạn không sửa được ${catalog.noun} này`}
          description={`Chỉ người đăng ${catalog.noun} mới sửa được.`}
          action={<Button as={Link} to={`${catalog.path}?selected=${id}`} variant='secondary'>Xem {catalog.noun}</Button>} />
      </div>
    )
  }
  return <EditorForm key={id} kind={kind} item={item.data} />
}

export default EditorPage
