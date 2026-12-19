import { fallbackTo } from '../../Components/Utils/images'
import { formatNumber } from '../../lib/format'
import { Card, StatusBadge } from '../../ui'
import { DIFFICULTY_TONE } from '../library/catalogConfig'

/** How the item will look in the library while it is being written, from the request body the form would send. */
export const PreviewCard = ({ catalog, body }) => {
  const name = catalog.name(body) || `Tên ${catalog.noun}`
  const type = catalog.type(body)
  const steps = (body.preparationMethods ?? body.processing ?? []).length
  const facts = catalog.facts({ ...body, calo: body.calo ?? '–', time: body.time ?? '–' })
  const perServing = catalog.kind === 'food' && body.calo != null && (body.ration ?? 1) > 1
    ? Math.round(body.calo / body.ration)
    : null

  return (
    <section className='flex flex-col gap-3' aria-label='Xem trước'>
      <h2 className='text-sm font-semibold text-muted'>Xem trước trong thư viện</h2>
      <Card className='flex flex-col overflow-hidden'>
        <img src={catalog.image(body) || catalog.placeholder} onError={fallbackTo(catalog.placeholder)} alt=''
          className='aspect-[4/3] w-full bg-surface-2 object-cover' />
        <div className='flex flex-col gap-2 p-4'>
          <div className='flex items-start justify-between gap-2'>
            <h3 className={catalog.name(body) ? 'text-base leading-snug font-semibold text-ink' : 'text-base leading-snug font-semibold text-muted'}>
              {name}
            </h3>
            {body.difficulty && <StatusBadge tone={DIFFICULTY_TONE[body.difficulty] ?? 'neutral'}>{body.difficulty}</StatusBadge>}
          </div>
          {type && <p className='text-sm text-muted'>{type}</p>}
          <div className='flex flex-wrap gap-x-3 text-sm text-muted'>
            {facts.map(({ icon: Icon, label }) => (
              <span key={label} className='inline-flex items-center gap-1'><Icon className='size-4' aria-hidden />{label}</span>
            ))}
          </div>
        </div>
      </Card>
      <ul className='flex list-none flex-col gap-1 pl-0 text-sm text-muted'>
        {perServing != null && <li>≈ {formatNumber(perServing)} kcal mỗi người</li>}
        {body.support && <li>{catalog.kind === 'food' ? 'Dinh dưỡng' : 'Nhóm cơ'}: <span className='text-ink'>{body.support}</span></li>}
        <li>{steps > 0 ? `${steps} bước hướng dẫn` : 'Chưa có bước hướng dẫn'}</li>
      </ul>
    </section>
  )
}
