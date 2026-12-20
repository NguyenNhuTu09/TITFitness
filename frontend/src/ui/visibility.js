import { Globe2, Lock, Users } from 'lucide-react'

/** Who can see a food, exercise or plan (Visibility in docs/api/social-v1.yaml). */
export const VISIBILITY = {
  PUBLIC: { label: 'Công khai', hint: 'Mọi người', icon: Globe2 },
  FOLLOWERS: { label: 'Người theo dõi', hint: 'Chỉ người theo dõi bạn, trên trang cá nhân', icon: Users },
  PRIVATE: { label: 'Chỉ mình tôi', hint: 'Không ai khác thấy', icon: Lock },
}
