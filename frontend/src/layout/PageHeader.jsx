/** Page title row: title, short description and actions on the right. */
export const PageHeader = ({ title, description, actions }) => (
  <div className='flex flex-wrap items-end justify-between gap-4'>
    <div>
      <h1 className='text-2xl font-semibold tracking-tight text-ink sm:text-3xl'>{title}</h1>
      {description && <p className='mt-1 text-sm text-muted'>{description}</p>}
    </div>
    {actions && <div className='flex items-center gap-2'>{actions}</div>}
  </div>
)
