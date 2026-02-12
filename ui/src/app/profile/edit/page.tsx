'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { ChevronLeft, Camera, Copy, Lock, Loader2 } from 'lucide-react'
import { useSession } from "next-auth/react"
import { useToast } from "@/components/ui/use-toast" // 如果报错找不到，请看第三步

export default function EditProfilePage() {
  const router = useRouter()
  const { data: session } = useSession()
  const { toast } = useToast()
  
  // 表单状态
  const [nickname, setNickname] = useState(session?.user?.name || 'User_Name')
  const [bio, setBio] = useState('这个人很懒，还没有写个人简介...')
  const [loading, setLoading] = useState(false)

  // 模拟保存逻辑
  const handleSave = async () => {
    // 1. 验证昵称非空
    if (!nickname.trim()) {
      toast({ title: "错误", description: "昵称不能为空", variant: "destructive" })
      return
    }
    // 2. 验证昵称长度 (20汉字/字符)
    if (nickname.length > 20) {
      toast({ title: "错误", description: "昵称不能超过20个字符", variant: "destructive" })
      return
    }

    setLoading(true)
    // 模拟 API 请求延迟
    await new Promise(resolve => setTimeout(resolve, 1000))
    setLoading(false)
    
    toast({ title: "保存成功", description: "个人资料已更新" })
    router.push('/profile') // 保存后跳转回个人中心
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      
      {/* 1. 顶部导航 (返回按钮) */}
      <div className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors w-fit">
        <Link href="/profile" className="flex items-center gap-1">
          <ChevronLeft className="w-4 h-4" />
          <span className="text-sm font-medium">返回个人中心</span>
        </Link>
      </div>

      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">账号设置</h1>
      </div>

      {/* 2. 主体卡片 (白色背景 / 居中) */}
      <div className="bg-background rounded-xl border shadow-sm p-8 md:p-12">
        
        {/* A. 头像区域 (居中) */}
        <div className="flex flex-col items-center mb-10">
          <div className="relative group cursor-pointer">
            <Avatar className="w-28 h-28 border-4 border-muted/50">
              <AvatarImage src={session?.user?.image || ''} />
              <AvatarFallback className="text-3xl">{nickname[0]?.toUpperCase()}</AvatarFallback>
            </Avatar>
            {/* 修改头像遮罩 */}
            <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <Camera className="w-8 h-8 text-white" />
            </div>
          </div>
          <Button variant="ghost" size="sm" className="mt-4 text-muted-foreground hover:text-primary">
            修改头像
          </Button>
        </div>

        {/* B. 表单区域 */}
        <div className="space-y-8 max-w-2xl mx-auto">
          
          {/* 第一行：昵称 + ID */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="nickname" className="text-foreground/80">
                昵称 <span className="text-red-500">*</span>
              </Label>
              <Input 
                id="nickname" 
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="请输入昵称"
                maxLength={20}
                className="bg-secondary/20 focus:bg-background transition-colors"
              />
              <p className="text-xs text-muted-foreground text-right">
                {nickname.length}/20
              </p>
            </div>

            <div className="space-y-2">
              <Label className="text-foreground/80">用户ID</Label>
              <div className="relative">
                <Input 
                  value={session?.user?.id || '2014303680312119298'} 
                  readOnly 
                  className="bg-muted/50 text-muted-foreground pr-10 cursor-not-allowed font-mono"
                />
                <Button 
                  size="icon" 
                  variant="ghost" 
                  className="absolute right-1 top-1 h-8 w-8 text-muted-foreground hover:text-foreground"
                  onClick={() => toast({ title: "已复制 UID" })}
                >
                  <Copy className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          </div>

          {/* 第二行：个人签名 */}
          <div className="space-y-2">
            <Label htmlFor="bio" className="text-foreground/80">个人签名</Label>
            <Textarea 
              id="bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="请输入个人签名，展示你的个性..."
              className="bg-secondary/20 focus:bg-background transition-colors min-h-[120px] resize-none"
              maxLength={100}
            />
            <p className="text-xs text-muted-foreground text-right">
              {bio.length}/100
            </p>
          </div>

          <div className="h-px bg-border/50 my-6" />

          {/* 第三行：安全设置 (密码) */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-foreground/80">安全设置</h3>
            <div className="flex items-center justify-between p-4 rounded-lg border bg-secondary/10">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-full">
                  <Lock className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-medium">登录密码</span>
                  <span className="text-xs text-muted-foreground">已设置，定期修改密码有助于保护账号安全</span>
                </div>
              </div>
              <Button variant="outline" size="sm">
                修改密码
              </Button>
            </div>
          </div>

          {/* 底部保存按钮 */}
          <div className="pt-6">
            <Button 
              className="w-full h-11 text-base font-medium shadow-md hover:shadow-lg transition-all" 
              onClick={handleSave}
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  保存中...
                </>
              ) : (
                '保 存'
              )}
            </Button>
          </div>

        </div>
      </div>
    </div>
  )
}


// 'use client'

// import { useState } from 'react'
// import Link from 'next/link'
// import { useRouter } from 'next/navigation'
// import { Button } from '@/components/ui/button'
// import { Input } from '@/components/ui/input'
// import { Label } from '@/components/ui/label'
// import { Textarea } from '@/components/ui/textarea'
// import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
// import { ChevronLeft, Camera, Copy, Lock, Loader2 } from 'lucide-react'
// import { useSession } from "next-auth/react"
// import { toast } from "sonner" // 确保使用已安装的 sonner

// export default function EditProfilePage() {
//   const router = useRouter()
//   const { data: session } = useSession()
  
//   const [nickname, setNickname] = useState(session?.user?.name || 'Promise')
//   const [bio, setBio] = useState('这个人很懒，还没有写个人简介...')
//   const [loading, setLoading] = useState(false)

//   const handleSave = async () => {
//     if (!nickname.trim()) {
//       toast.error("昵称不能为空")
//       return
//     }

//     setLoading(true)
//     await new Promise(resolve => setTimeout(resolve, 1000))
//     setLoading(false)
    
//     toast.success("个人资料已更新")
//     router.push('/profile') 
//   }

//   return (
//     <div className="max-w-4xl mx-auto p-6 space-y-6">
//       <div className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors w-fit">
//         <Link href="/profile" className="flex items-center gap-1">
//           <ChevronLeft className="w-4 h-4" />
//           <span className="text-sm font-medium">返回个人中心</span>
//         </Link>
//       </div>

//       <div className="bg-background rounded-xl border shadow-sm p-8 md:p-12">
//         <div className="flex flex-col items-center mb-10">
//           <div className="relative group cursor-pointer">
//             <Avatar className="w-28 h-28 border-4 border-muted/50">
//               <AvatarImage src={session?.user?.image || ''} />
//               <AvatarFallback className="text-3xl">{nickname[0]?.toUpperCase()}</AvatarFallback>
//             </Avatar>
//             <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
//               <Camera className="w-8 h-8 text-white" />
//             </div>
//           </div>
//           <Button variant="ghost" size="sm" className="mt-4 text-muted-foreground hover:text-primary">
//             修改头像
//           </Button>
//         </div>

//         <div className="space-y-8 max-w-2xl mx-auto">
//           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
//             <div className="space-y-2">
//               <Label htmlFor="nickname">昵称</Label>
//               <Input 
//                 id="nickname" 
//                 value={nickname}
//                 onChange={(e) => setNickname(e.target.value)}
//                 maxLength={20}
//               />
//             </div>
//             <div className="space-y-2">
//               <Label>用户ID</Label>
//               <div className="relative">
//                 <Input value={session?.user?.id || 'cmkni093'} readOnly className="bg-muted" />
//                 <Button 
//                   size="icon" variant="ghost" className="absolute right-1 top-1 h-8 w-8"
//                   onClick={() => {
//                     navigator.clipboard.writeText(session?.user?.id || 'cmkni093')
//                     toast.success("已复制 UID")
//                   }}
//                 >
//                   <Copy className="w-3.5 h-3.5" />
//                 </Button>
//               </div>
//             </div>
//           </div>

//           <div className="space-y-2">
//             <Label htmlFor="bio">个人签名</Label>
//             <Textarea 
//               id="bio"
//               value={bio}
//               onChange={(e) => setBio(e.target.value)}
//               className="min-h-[120px]"
//               maxLength={100}
//             />
//           </div>

//           <Button className="w-full h-11" onClick={handleSave} disabled={loading}>
//             {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : '保 存'}
//           </Button>
//         </div>
//       </div>
//     </div>
//   )
// }
