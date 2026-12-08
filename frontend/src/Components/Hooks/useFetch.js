import { useCallback, useEffect, useState } from 'react'
import { errorMessage } from '../../api/client'

/**
 * Runs an async loader (usually one of the api/endpoints functions) when the component
 * mounts and whenever a value in deps changes. Returns { data, error, loading, reload, setData }.
 *
 *   const { data: foods, loading } = useFetch(() => foodApi.findAll(), [], [])
 */
const useFetch = (loader, deps, initialData = null) => {
  const [state, setState] = useState({ data: initialData, error: null, loadedKey: null })
  const [version, setVersion] = useState(0)
  const key = JSON.stringify([...deps, version])

  useEffect(() => {
    let cancelled = false
    loader()
      .then((data) => !cancelled && setState({ data, error: null, loadedKey: key }))
      .catch((err) => !cancelled && setState((prev) => ({ ...prev, error: errorMessage(err), loadedKey: key })))
    return () => {
      cancelled = true
    }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps -- deps are encoded in key

  const setData = useCallback(
    (update) => setState((prev) => ({ ...prev, data: typeof update === 'function' ? update(prev.data) : update })),
    [],
  )
  const reload = useCallback(() => setVersion((v) => v + 1), [])

  const loading = state.loadedKey !== key
  return { data: state.data, error: loading ? null : state.error, loading, reload, setData }
}
export default useFetch
