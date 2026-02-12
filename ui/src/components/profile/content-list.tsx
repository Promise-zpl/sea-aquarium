'use client'

import { useState } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Search, Filter, Heart, Download, Eye } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export function ContentList() {
  const [activeTab, setActiveTab] = useState("published")
  const [activeFilter, setActiveFilter] = useState("all")

  // 模拟数据类型定义
  const filters = [
    { id: "all", label: "全部" },
    { id: "model", label: "模型" },
    { id: "workflow", label: "工作流" },
    { id: "image", label: "图片" },
    { id: "video", label: "视频" },
  ]

  return (
    <div className="w-full bg-background rounded-xl border shadow-sm min-h-[500px]">
      <Tabs defaultValue="published" className="w-full" onValueChange={setActiveTab}>
        
        {/* 1. 顶部工具栏 (LibLib 风格) */}
        <div className="flex flex-col space-y-4 p-4 border-b">
          
          {/* Level 1: 主 Tab (发布/收藏) */}
          <div className="flex items-center justify-between">
            <TabsList className="bg-transparent p-0 h-auto justify-start space-x-6">
              <TabsTrigger 
                value="published" 
                className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none px-0 pb-2 text-base font-semibold text-muted-foreground"
              >
                我的发布
              </TabsTrigger>
              <TabsTrigger 
                value="collections" 
                className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none px-0 pb-2 text-base font-semibold text-muted-foreground"
              >
                我的收藏
              </TabsTrigger>
              <TabsTrigger 
                value="likes" 
                className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none px-0 pb-2 text-base font-semibold text-muted-foreground"
              >
                点赞历史
              </TabsTrigger>
            </TabsList>
            
            {/* 右侧：搜索与排序 */}
            <div className="hidden md:flex items-center gap-3">
               <div className="relative w-48">
                 <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                 <Input placeholder="搜索作品..." className="pl-9 h-9 bg-secondary/30" />
               </div>
               <Select defaultValue="newest">
                 <SelectTrigger className="w-[120px] h-9">
                   <SelectValue placeholder="排序" />
                 </SelectTrigger>
                 <SelectContent>
                   <SelectItem value="newest">最新发布</SelectItem>
                   <SelectItem value="hottest">最多点赞</SelectItem>
                   <SelectItem value="downloads">最多下载</SelectItem>
                 </SelectContent>
               </Select>
            </div>
          </div>

          {/* Level 2: 类型筛选 Chips (Pill Shape) */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            {filters.map((filter) => (
              <button
                key={filter.id}
                onClick={() => setActiveFilter(filter.id)}
                className={`
                  px-4 py-1.5 rounded-full text-sm font-medium transition-all whitespace-nowrap
                  ${activeFilter === filter.id 
                    ? "bg-black text-white dark:bg-white dark:text-black shadow-md" 
                    : "bg-secondary/50 text-muted-foreground hover:bg-secondary hover:text-foreground"}
                `}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        {/* 2. 内容网格区 */}
        <div className="p-6 bg-slate-50/30 dark:bg-slate-900/10 min-h-[400px]">
          
          {/* Tab Content: 我的发布 */}
          <TabsContent value="published" className="mt-0">
            {/* 这里的 Grid 模拟了空状态和有数据的状态 */}
            <EmptyState />
          </TabsContent>

          {/* Tab Content: 我的收藏 */}
          <TabsContent value="collections" className="mt-0">
             <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* 模拟卡片 1 */}
                <MockCard title="赛博朋克机甲 Lora" type="Model" imageColor="bg-blue-100" />
                <MockCard title="清新日系人像工作流" type="Workflow" imageColor="bg-pink-100" />
                <MockCard title="未来城市概念图" type="Image" imageColor="bg-purple-100" />
             </div>
          </TabsContent>
          
           {/* Tab Content: 点赞 */}
           <TabsContent value="likes" className="mt-0">
            <EmptyState label="暂无点赞内容" />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  )
}

// 辅助组件：空状态
function EmptyState({ label = "暂无发布作品" }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-32 h-32 bg-secondary/50 rounded-full flex items-center justify-center mb-4">
        <Filter className="w-12 h-12 text-muted-foreground/30" />
      </div>
      <h3 className="text-lg font-medium text-foreground">{label}</h3>
      <p className="text-muted-foreground text-sm mt-2 max-w-sm">
        快去创作你的第一个作品，或者探索社区寻找灵感吧！
      </p>
      <Button className="mt-6 bg-primary text-white">
        开始创作
      </Button>
    </div>
  )
}

// 辅助组件：模拟卡片
function MockCard({ title, type, imageColor }: { title: string, type: string, imageColor: string }) {
  return (
    <div className="group relative bg-card rounded-xl border overflow-hidden hover:shadow-lg transition-all cursor-pointer">
      {/* 封面图占位 */}
      <div className={`aspect-[3/4] ${imageColor} relative`}>
        <div className="absolute top-2 left-2 bg-black/50 backdrop-blur-sm text-white text-[10px] px-2 py-0.5 rounded-full">
          {type}
        </div>
      </div>
      
      {/* 底部信息 */}
      <div className="p-3">
        <h4 className="font-medium text-sm truncate">{title}</h4>
        <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
           <div className="flex items-center gap-1">
             <div className="w-4 h-4 rounded-full bg-slate-300"></div>
             <span>User123</span>
           </div>
           <div className="flex items-center gap-3">
             <span className="flex items-center gap-0.5"><Heart className="w-3 h-3" /> 128</span>
             <span className="flex items-center gap-0.5"><Download className="w-3 h-3" /> 5k</span>
           </div>
        </div>
      </div>
    </div>
  )
}