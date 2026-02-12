'use client'

import { useState } from 'react'
import { 
  Users, 
  Settings, 
  Plus, 
  MoreHorizontal, 
  Shield, 
  Crown, 
  User as UserIcon,
  LayoutGrid,
  Sparkles,
  Search
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card'
import { 
  Avatar, 
  AvatarFallback, 
  AvatarImage 
} from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table"
import { MOCK_MEMBERS, MOCK_TEAM_INFO } from './data'

export default function TeamPage() {
  const [activeTab, setActiveTab] = useState('members')

  // 角色标签渲染辅助函数
  const renderRoleBadge = (role: string) => {
    switch (role) {
      case 'OWNER':
        return <Badge className="bg-yellow-500/15 text-yellow-600 hover:bg-yellow-500/25 border-0"><Crown className="w-3 h-3 mr-1" /> 所有者</Badge>
      case 'ADMIN':
        return <Badge className="bg-blue-500/15 text-blue-600 hover:bg-blue-500/25 border-0"><Shield className="w-3 h-3 mr-1" /> 管理员</Badge>
      default:
        return <Badge variant="secondary" className="text-slate-500"><UserIcon className="w-3 h-3 mr-1" /> 成员</Badge>
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900/50 p-6 space-y-6">
      
      {/* 1. 团队概览卡片 (Header) */}
      <Card className="border-none shadow-sm bg-white dark:bg-slate-900">
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row gap-6 items-start md:items-center justify-between">
            <div className="flex items-center gap-5">
              {/* 团队 Logo */}
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-blue-500/20">
                <Users className="w-10 h-10 text-white" />
              </div>
              
              <div className="space-y-1">
                <div className="flex items-center gap-3">
                  <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">{MOCK_TEAM_INFO.name}</h1>
                  <Badge variant="outline" className="border-blue-200 text-blue-600 bg-blue-50 dark:bg-blue-900/20">
                    {MOCK_TEAM_INFO.plan}
                  </Badge>
                </div>
                <p className="text-sm text-slate-500 max-w-lg">
                  {MOCK_TEAM_INFO.description}
                </p>
                <div className="flex items-center gap-4 text-xs text-slate-400 pt-1">
                  <span>ID: {MOCK_TEAM_INFO.id}</span>
                  <span>•</span>
                  <span>创建于 2026-01-01</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 w-full md:w-auto">
              <Button variant="outline" className="gap-2">
                <Settings className="w-4 h-4" /> 团队设置
              </Button>
              <Button className="gap-2 bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-500/20">
                <Plus className="w-4 h-4" /> 邀请成员
              </Button>
            </div>
          </div>

          {/* 数据统计条 */}
          <div className="grid grid-cols-3 md:w-1/2 mt-8 border-t pt-6 gap-8">
            <div>
              <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">{MOCK_TEAM_INFO.memberCount} / {MOCK_TEAM_INFO.maxMembers}</div>
              <div className="text-xs text-slate-500 font-medium uppercase tracking-wider mt-1">团队成员</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">{MOCK_TEAM_INFO.assetCount}</div>
              <div className="text-xs text-slate-500 font-medium uppercase tracking-wider mt-1">共享资产</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">12.5k</div>
              <div className="text-xs text-slate-500 font-medium uppercase tracking-wider mt-1">本月消耗积分</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 2. 主要内容区 (Tabs) */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="bg-white dark:bg-slate-900 p-1 h-12 border border-slate-200 dark:border-slate-800 rounded-xl">
          <TabsTrigger value="members" className="data-[state=active]:bg-slate-100 dark:data-[state=active]:bg-slate-800 h-10 px-6 rounded-lg">
            <Users className="w-4 h-4 mr-2" /> 成员管理
          </TabsTrigger>
          <TabsTrigger value="assets" className="data-[state=active]:bg-slate-100 dark:data-[state=active]:bg-slate-800 h-10 px-6 rounded-lg">
            <LayoutGrid className="w-4 h-4 mr-2" /> 团队空间
          </TabsTrigger>
          <TabsTrigger value="workflows" className="data-[state=active]:bg-slate-100 dark:data-[state=active]:bg-slate-800 h-10 px-6 rounded-lg">
            <Sparkles className="w-4 h-4 mr-2" /> 共享工作流
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: 成员管理 */}
        <TabsContent value="members">
          <Card className="border-none shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg">成员列表</CardTitle>
                <CardDescription>管理团队成员权限及资源使用情况</CardDescription>
              </div>
              <div className="relative w-64">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                <Input placeholder="搜索成员..." className="pl-9 bg-slate-50 border-none" />
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-[300px]">成员信息</TableHead>
                    <TableHead>角色权限</TableHead>
                    <TableHead>加入时间</TableHead>
                    <TableHead>积分消耗</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {MOCK_MEMBERS.map((member) => (
                    <TableRow key={member.id} className="group">
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-3">
                          <Avatar>
                            <AvatarImage src={member.avatar} />
                            <AvatarFallback className="bg-blue-100 text-blue-600 font-bold">
                              {member.name[0]}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex flex-col">
                            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{member.name}</span>
                            <span className="text-xs text-slate-500">{member.email}</span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{renderRoleBadge(member.role)}</TableCell>
                      <TableCell className="text-slate-500 text-sm">{member.joinedAt}</TableCell>
                      <TableCell className="text-slate-900 font-medium">{member.creditsUsed.toLocaleString()}</TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-slate-900">
                              <MoreHorizontal className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>管理成员</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem>查看详情</DropdownMenuItem>
                            <DropdownMenuItem>修改权限</DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem className="text-red-600">移出团队</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 2: 团队空间 (复用资产库概念) */}
        <TabsContent value="assets">
          <div className="flex flex-col items-center justify-center py-20 bg-white dark:bg-slate-900 rounded-xl border border-dashed border-slate-200">
            <div className="bg-blue-50 p-4 rounded-full mb-4">
              <LayoutGrid className="w-8 h-8 text-blue-500" />
            </div>
            <h3 className="text-lg font-medium text-slate-900">团队共享资产库</h3>
            <p className="text-sm text-slate-500 max-w-sm text-center mt-2 mb-6">
              这里展示团队成员设为“公开”的所有图片和视频资产。
              (您可以直接复用 AssetsPage 的组件放在这里)
            </p>
            <Button variant="outline">前往上传资产</Button>
          </div>
        </TabsContent>
        
        {/* Tab 3: 工作流 */}
        <TabsContent value="workflows">
           <div className="flex flex-col items-center justify-center py-20 bg-white dark:bg-slate-900 rounded-xl border border-dashed border-slate-200">
             <div className="bg-purple-50 p-4 rounded-full mb-4">
               <Sparkles className="w-8 h-8 text-purple-500" />
             </div>
             <h3 className="text-lg font-medium text-slate-900">ComfyUI 工作流模版</h3>
             <p className="text-sm text-slate-500 mt-2">标准化团队生产力，即将上线...</p>
           </div>
        </TabsContent>

      </Tabs>
    </div>
  )
}