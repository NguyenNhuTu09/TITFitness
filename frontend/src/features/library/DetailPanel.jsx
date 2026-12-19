import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarPlus, Pencil, Trash2, X } from 'lucide-react'

import { errorMessage } from '../../api/client'
import { useCatalogItem, useDeleteCatalogItem } from '../../api/queries'
import { useAuth } from '../../Context/useAuth'
import { fallbackTo } from '../../Components/Utils/images'
import { Avatar, Button, ErrorState, Modal, Skeleton, StatusBadge, useToast } from '../../ui'
import { AddToPlanModal } from './AddToPlanModal'
import { DIFFICULTY_TONE } from './catalogConfig'
import { ReactionButtons } from './ReactionButtons'

const Section = ({ title, children }) => (
  <section className='flex flex-col gap-2'>
    <h3 className='text-sm font-semibold text-ink'>{title}</h3>
    {children}
  </section>
)

const Steps = ({ steps }) => (
  <ol className='flex list-none flex-col gap-3 pl-0'>
    {steps.map((step, i) => (
      <li key={i} className='flex gap-3 text-sm text-ink'>
        <span className='grid size-6 shrink-0 place-items-center rounded-full bg-surface-2 text-xs font-semibold text-muted'>{i + 1}</span>
        <span className='pt-0.5'>{step}</span>
      </li>
    ))}
  </ol>
)

const Facts = ({ facts }) => (
  <dl className='grid grid-cols-2 gap-2'>
    {facts.filter(([, value]) => value != null && value !== '').map(([label, value]) => (
      <div key={label} className='rounded-xl bg-surface-2 px-3 py-2'>
        <dt className='text-xs text-muted'>{label}</dt>
        <dd className='text-sm font-semibold text-ink'>{value}</dd>
      </div>
    ))}
  </dl>
)

const FoodBody = ({ food }) => {
  const perServing = Math.round(food.calo / (food.ration || 1))
  const steps = (food.preparationMethods ?? []).map((step) => step.descCook).filter(Boolean)
  return (
    <>
      <Facts facts={[
        ['Calo mỗi phần', `${perServing} kcal`],
        ['Khẩu phần', `${food.ration ?? 1} người`],
        ['Quốc gia', food.country],
        ['Cách nấu', food.cookingMethod],
      ]} />
      {food.descFood && <p className='text-sm text-muted'>{food.descFood}</p>}
      <Section title='Nguyên liệu'>
        <ul className='flex list-none flex-col gap-1 pl-0 text-sm text-ink'>
          {food.mainMaterial && <li><span className='text-muted'>Chính: </span>{food.mainMaterial}</li>}
          {food.auxiliaryMaterials && <li><span className='text-muted'>Phụ: </span>{food.auxiliaryMaterials}</li>}
          {food.additives && <li><span className='text-muted'>Gia vị: </span>{food.additives}</li>}
        </ul>
      </Section>
      {steps.length > 0 && <Section title='Cách làm'><Steps steps={steps} /></Section>}
    </>
  )
}

const ExerciseBody = ({ exercise }) => {
  const steps = (exercise.processing ?? []).map((step) => step.descProcess).filter(Boolean)
  return (
    <>
      <Facts facts={[
        ['Calo tiêu thụ', `${exercise.calo} kcal`],
        ['Thời gian', `${exercise.time} phút`],
        ['Nhóm', exercise.typeExer],
        ['Phù hợp với', exercise.targetAudience],
      ]} />
      {exercise.descExer && <p className='text-sm text-muted'>{exercise.descExer}</p>}
      {steps.length > 0 && <Section title='Cách tập'><Steps steps={steps} /></Section>}
    </>
  )
}

/** Full detail of the selected food or exercise, with like, save, add to plan and (for its author) delete. */
export const DetailPanel = ({ config, id, onClose, showClose }) => {
  const { user } = useAuth()
  const toast = useToast()
  const { data: item, isPending, isError, error, refetch } = useCatalogItem(config.kind, id)
  const remove = useDeleteCatalogItem(config.kind)
  const [adding, setAdding] = useState(false)
  const [confirming, setConfirming] = useState(false)

  if (isPending) {
    return (
      <div className='flex flex-col gap-4' aria-label='Đang tải'>
        <Skeleton className='aspect-[4/3]' />
        <Skeleton className='h-6 w-2/3' />
        <Skeleton className='h-20' />
      </div>
    )
  }
  if (isError) return <ErrorState error={errorMessage(error)} onRetry={() => refetch()} />

  const canManage = item.author?.id === user.id || user.role === 'Admin'
  const name = config.name(item)

  const confirmDelete = () => remove.mutate(item.id, {
    onSuccess: () => {
      toast(`Đã xoá ${name}`)
      setConfirming(false)
      onClose()
    },
  })

  return (
    <article className='flex flex-col gap-5' aria-label={`Chi tiết ${name}`}>
      <div className='relative'>
        <img src={config.image(item) || config.placeholder} onError={fallbackTo(config.placeholder)} alt=''
          className='aspect-[4/3] w-full rounded-card bg-surface-2 object-cover' />
        {showClose && (
          <Button variant='secondary' size='icon' aria-label='Đóng chi tiết' onClick={onClose}
            className='absolute top-3 right-3 rounded-full'>
            <X className='size-4' aria-hidden />
          </Button>
        )}
      </div>
      <div className='flex flex-col gap-2'>
        <div className='flex flex-wrap items-center gap-2'>
          <StatusBadge>{config.type(item)}</StatusBadge>
          {item.difficulty && <StatusBadge tone={DIFFICULTY_TONE[item.difficulty] ?? 'neutral'}>{item.difficulty}</StatusBadge>}
        </div>
        <h2 className='text-xl font-semibold tracking-tight text-ink'>{name}</h2>
        {item.author && (
          <Link to={`/app/users/${item.author.id}`} className='flex items-center gap-2 self-start text-sm text-muted no-underline hover:text-ink'>
            <Avatar src={item.author.avatar} name={item.author.lastFirstName ?? item.author.userName} size='sm' />
            {item.author.lastFirstName ?? item.author.userName}
          </Link>
        )}
      </div>
      <div className='flex flex-wrap items-center gap-2'>
        <Button onClick={() => setAdding(true)}><CalendarPlus className='size-4' aria-hidden />Thêm vào kế hoạch</Button>
        <ReactionButtons kind={config.kind} item={item} onError={(err) => toast(errorMessage(err), { tone: 'danger' })} />
      </div>

      {config.kind === 'food' ? <FoodBody food={item} /> : <ExerciseBody exercise={item} />}

      {canManage && (
        <div className='flex flex-wrap gap-2 border-t border-line pt-4'>
          <Button as={Link} to={`${config.path}/${item.id}/edit`} variant='secondary' size='sm'>
            <Pencil className='size-4' aria-hidden />Sửa {config.noun}
          </Button>
          <Button variant='ghost' size='sm' className='text-danger' onClick={() => setConfirming(true)}>
            <Trash2 className='size-4' aria-hidden />Xoá
          </Button>
        </div>
      )}

      <AddToPlanModal config={config} item={item} open={adding} onClose={() => setAdding(false)} />
      <Modal open={confirming} onClose={() => setConfirming(false)} title={`Xoá ${name}?`}
        description='Kế hoạch đã có món này vẫn giữ bản sao của nó. Không thể hoàn tác.'
        footer={(
          <>
            <Button variant='secondary' onClick={() => setConfirming(false)}>Huỷ</Button>
            <Button variant='danger' loading={remove.isPending} onClick={confirmDelete}>Xoá</Button>
          </>
        )}>
        {remove.isError && <p role='alert' className='text-sm text-danger'>{errorMessage(remove.error)}</p>}
      </Modal>
    </article>
  )
}
