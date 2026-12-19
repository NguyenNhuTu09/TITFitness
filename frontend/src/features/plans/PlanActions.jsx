import { useState } from 'react'
import { CheckCircle2, Copy, MoreHorizontal, Pencil, RotateCcw, Trash2 } from 'lucide-react'
import { errorMessage } from '../../api/client'
import { useDeletePlan, useUpdatePlan } from '../../api/queries'
import { Button, ConfirmDialog, Menu, useToast } from '../../ui'
import { DuplicateModal } from './DuplicateModal'
import { PlanFormModal } from './PlanFormModal'

/** The "…" menu of a plan (edit, duplicate, complete, delete) with the dialogs it opens. */
export const PlanActions = ({ plan, onDeleted, onDuplicated, align = 'end', className }) => {
  const toast = useToast()
  const update = useUpdatePlan()
  const remove = useDeletePlan()
  const [dialog, setDialog] = useState(null)
  const close = () => setDialog(null)
  const completed = plan.status === 'COMPLETED'

  const toggleStatus = () => update.mutate(
    { planId: plan.id, changes: { status: completed ? 'IN_PROGRESS' : 'COMPLETED' } },
    {
      onSuccess: () => toast(completed ? 'Đã mở lại kế hoạch' : 'Đã đánh dấu hoàn thành'),
      onError: (error) => toast(errorMessage(error), { tone: 'danger' }),
    },
  )

  const items = [
    { label: 'Sửa tên và mục tiêu', icon: Pencil, onSelect: () => setDialog('edit') },
    { label: 'Nhân bản', icon: Copy, onSelect: () => setDialog('duplicate') },
    completed
      ? { label: 'Mở lại', icon: RotateCcw, onSelect: toggleStatus }
      : { label: 'Đánh dấu hoàn thành', icon: CheckCircle2, onSelect: toggleStatus },
    { label: 'Xoá kế hoạch', icon: Trash2, danger: true, onSelect: () => setDialog('delete') },
  ]

  return (
    <>
      <Menu align={align} label={`Thao tác với ${plan.planName}`} items={items} className={className}
        trigger={(props) => (
          <Button {...props} variant='ghost' size='icon' aria-label={`Thao tác với ${plan.planName}`}>
            <MoreHorizontal className='size-5' aria-hidden />
          </Button>
        )} />
      <PlanFormModal open={dialog === 'edit'} onClose={close} plan={plan} />
      <DuplicateModal open={dialog === 'duplicate'} onClose={close} plan={plan}
        onDuplicated={(copy) => { toast(`Đã tạo "${copy.planName}"`); onDuplicated?.(copy) }} />
      <ConfirmDialog open={dialog === 'delete'} onClose={() => { remove.reset(); close() }}
        title={`Xoá "${plan.planName}"?`}
        description='Mọi ngày, món ăn và bài tập trong kế hoạch sẽ bị xoá và không khôi phục được.'
        confirmLabel='Xoá kế hoạch' loading={remove.isPending} error={remove.isError ? errorMessage(remove.error) : null}
        onConfirm={() => remove.mutate(plan.id, {
          onSuccess: () => { close(); toast('Đã xoá kế hoạch'); onDeleted?.() },
        })} />
    </>
  )
}
