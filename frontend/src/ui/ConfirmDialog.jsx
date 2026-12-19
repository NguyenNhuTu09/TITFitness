import { Button } from './Button'
import { Modal } from './Modal'

/** Asks before something that cannot be undone. `onConfirm` runs the action; keep the dialog open while `loading`. */
export const ConfirmDialog = ({ open, onClose, onConfirm, title, description, confirmLabel = 'Xoá', loading, error }) => (
  <Modal open={open} onClose={onClose} title={title} description={description}
    footer={(
      <>
        <Button variant='secondary' onClick={onClose}>Huỷ</Button>
        <Button variant='danger' loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
      </>
    )}>
    {error && <p role='alert' className='text-sm text-danger'>{error}</p>}
  </Modal>
)
