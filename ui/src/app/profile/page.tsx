'use client'

import { ProfileHeader } from "@/components/profile/profile-header"
import { ContentList } from "@/components/profile/content-list"

export default function ProfilePage() {
  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* 1. 头部区域 */}
      <ProfileHeader />

      {/* 2. 内容列表区域 */}
      <ContentList />
    </div>
  )
}