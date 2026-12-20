/** Text and link of a notification (Notification in social-v1.yaml). */
export const notificationText = (n) => {
  const title = n.target?.title
  switch (n.type) {
    case 'FOLLOW': return 'đã bắt đầu theo dõi bạn'
    case 'FOLLOW_REQUEST': return 'muốn theo dõi bạn'
    case 'FOLLOW_ACCEPTED': return 'đã chấp nhận yêu cầu theo dõi của bạn'
    case 'LIKE_FOOD': return `đã thích món ăn “${title}” của bạn`
    case 'LIKE_EXERCISE': return `đã thích bài tập “${title}” của bạn`
    case 'PLAN_COPIED': return `đã dùng kế hoạch “${title}” của bạn`
    default: return 'có hoạt động mới'
  }
}

export const notificationLink = (n) => {
  switch (n.type) {
    case 'FOLLOW_REQUEST': return '/app/notifications?tab=requests'
    case 'LIKE_FOOD': return `/app/menu?selected=${n.target?.id}`
    case 'LIKE_EXERCISE': return `/app/exercises?selected=${n.target?.id}`
    case 'PLAN_COPIED': return `/app/plans/${n.target?.id}`
    default: return `/app/users/${n.actor.id}`
  }
}

export const actorName = (n) => n.actor.lastFirstName ?? n.actor.userName
