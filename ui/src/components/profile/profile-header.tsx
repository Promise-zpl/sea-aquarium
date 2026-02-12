'use client'

import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Settings, Share2, MapPin, Link as LinkIcon, Edit } from 'lucide-react'
import { useSession } from "next-auth/react"
// 👇 1. 引入 Link 组件
import Link from 'next/link'

export function ProfileHeader() {
  const { data: session } = useSession()
  const user = session?.user

  return (
    <div className="w-full bg-background rounded-xl border shadow-sm overflow-hidden mb-6">
      {/* 顶部背景图 */}
      <div className="h-32 md:h-48 bg-gradient-to-r from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 relative">
        {/* 这里后续可以放 <Image /> */}
      </div>

      {/* 信息主体区 */}
      <div className="px-6 pb-6 relative">
        <div className="flex flex-col md:flex-row items-start md:items-end gap-4 -mt-12 md:-mt-16 mb-4">
          
          {/* 头像 */}
          <div className="relative">
             <Avatar className="w-24 h-24 md:w-32 md:h-32 border-4 border-background shadow-md cursor-pointer hover:opacity-90 transition-opacity">
              <AvatarImage src={user?.image || ''} alt={user?.name || ''} />
              <AvatarFallback className="text-2xl bg-primary text-primary-foreground">
                {user?.name?.[0]?.toUpperCase() || 'U'}
              </AvatarFallback>
            </Avatar>
            <div className="absolute bottom-2 right-2 w-4 h-4 bg-green-500 border-2 border-background rounded-full"></div>
          </div>

          {/* 名字与ID */}
          <div className="flex-1 mt-2 md:mt-0">
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              {user?.name || '未登录用户'}
            </h1>
            <p className="text-sm text-muted-foreground mt-1 flex items-center gap-2">
              <span>UID: {user?.id?.slice(0, 8) || '88888888'}</span>
              <span className="w-1 h-1 bg-muted-foreground rounded-full"></span>
              <span className="flex items-center gap-1">
                <MapPin className="w-3 h-3" /> 未知星球
              </span>
            </p>
          </div>

          {/* 右侧操作按钮 */}
          <div className="flex items-center gap-2 mt-4 md:mt-0 w-full md:w-auto">
             <Button variant="outline" className="flex-1 md:flex-none">
               <Share2 className="w-4 h-4 mr-2" />
               分享
             </Button>

             {/* 👇 2. 用 Link 包裹按钮，实现跳转 */}
             <Link href="/profile/edit">
               <Button className="flex-1 md:flex-none bg-blue-600 hover:bg-blue-700 text-white">
                 <Edit className="w-4 h-4 mr-2" />
                 编辑资料
               </Button>
             </Link>
          </div>
        </div>

        {/* 个人简介 */}
        <div className="mb-6">
          <p className="text-muted-foreground text-sm leading-relaxed max-w-3xl">
            这个人很懒，还没有写个人简介...
          </p>
        </div>

        {/* 数据指标 */}
        <div className="flex items-center gap-6 border-t pt-4">
          <StatItem label="关注" value={12} />
          <StatItem label="粉丝" value={3408} />
          <StatItem label="获赞" value="1.2k" />
          <StatItem label="收藏" value={56} />
          <StatItem label="运行" value={892} />
        </div>
      </div>
    </div>
  )
}

function StatItem({ label, value }: { label: string, value: string | number }) {
  return (
    <div className="flex flex-col items-center md:items-start cursor-pointer group">
      <span className="text-lg font-bold text-foreground group-hover:text-primary transition-colors">
        {value}
      </span>
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  )
}