import { Link } from 'react-router-dom'
import { LOGO_URL } from '../Components/Utils/images'
import { cn } from '../ui'

/** The app's mark and name, linking home. */
export const Logo = ({ to = '/app/home', className }) => (
  <Link to={to} className={cn('flex items-center gap-2 text-inherit no-underline', className)}>
    {/* If the image host is unreachable, show the name alone rather than a broken image. */}
    <img src={LOGO_URL} alt='' className='size-8 rounded-lg' onError={(event) => { event.currentTarget.hidden = true }} />
    <span className='text-lg font-bold tracking-tight'>TITFitness</span>
  </Link>
)
