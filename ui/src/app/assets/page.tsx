'use client'

import { useState, useEffect } from 'react'
import { 
  Search, Download, Palette, ChevronDown, 
  Users, User, LayoutGrid, Video, Image as ImageIcon, 
  Calendar as CalendarIcon, X, Copy, Check, Trash2 
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { 
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Asset, AssetType, MediaType } from '@/types/asset'
import { cn } from '@/lib/utils'
import { useRouter } from 'next/navigation'

export default function AssetsPage() {
  const router = useRouter()

  const formatTypeLabel = (type: AssetType) => {
    switch (type) {
      case 'TEXT_TO_IMAGE':
        return '文本生图'
      case 'IMAGE_TO_IMAGE':
        return '图像转图'
      case 'TEXT_TO_VIDEO':
        return '文本生视'
      case 'IMAGE_TO_VIDEO':
        return '图生视频'
      default:
        return type
    }
  }
  
  const [isLoading, setIsLoading] = useState(true)
  const [assets, setAssets] = useState<Asset[]>([])
  
  const [currentMediaType, setCurrentMediaType] = useState<MediaType>('IMAGE')
  const [activeTab, setActiveTab] = useState<'all' | AssetType>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false)
  const [assetScope, setAssetScope] = useState<'personal' | 'team'>('personal')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  const [previewAsset, setPreviewAsset] = useState<Asset | null>(null)
  const [copiedPrompt, setCopiedPrompt] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)

  // 🟢 核心修改：从后端 API 拉取数据 (不再使用 assetService)
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true)
      try {
        const res = await fetch('/api/generations')
        
        // 如果未登录，后端会返回 401
        if (res.status === 401) {
           // 这里可以选择跳转登录，或者简单忽略
           console.log("未登录")
           return
        }

        const json = await res.json()
        
        if (json.success && Array.isArray(json.data)) {
          // 🔄 数据转换：将数据库的 Generation 格式转为前端的 Asset 格式
          const mappedAssets: Asset[] = json.data.map((item: any) => {
            // 判断是否为视频
            const isVideo = item.type.includes('VIDEO')

            const params = {
              ...(item.params || {}),
              prompt: item.prompt,
              negativePrompt: item.negativePrompt,
              cfg: item.params?.cfg ?? item.params?.cfg_scale,
              provider: item.params?.provider || item.params?.providerId
            }
            
            return {
              id: item.id,
              type: item.type, // e.g. TEXT_TO_VIDEO
              mediaType: isVideo ? 'VIDEO' : 'IMAGE',
              url: item.url,
              thumbnailUrl: item.thumbnailUrl || item.url, // 视频封面或图片本身
              createdAt: item.createdAt,
              isFavorite: item.isFavorite || false,
              userId: item.userId,
              // 关键：前端组件习惯从 asset.params.prompt 读取，而数据库里 prompt 是顶层字段
              // 所以我们要把顶层字段“塞”进 params 里
              params,
              width: item.width || item.params?.width,
              height: item.height || item.params?.height,
              duration: item.duration
            } as Asset
          })
          setAssets(mappedAssets)
        }
      } catch (e) {
        console.error("Failed to load assets", e)
      } finally {
        setIsLoading(false)
      }
    }
    loadData()
  }, [])

  // 🟢 新增：删除功能
  const handleDelete = async (assetId: string) => {
    if (!confirm('确定要删除这个资产吗？')) return

    // 1. 乐观更新：先在界面上移除
    setAssets(prev => prev.filter(a => a.id !== assetId))
    if (previewAsset?.id === assetId) setPreviewAsset(null)

    // 2. 发送请求给后端真正删除
    try {
      await fetch(`/api/generations?id=${assetId}`, { method: 'DELETE' })
    } catch (e) {
      console.error("Delete failed", e)
      alert("删除失败，请刷新重试")
    }
  }

  const handleMediaTypeChange = (type: MediaType) => {
    setCurrentMediaType(type)
    setActiveTab('all')
  }

  const filteredAssets = assets.filter(asset => {
    if (asset.mediaType !== currentMediaType) return false
    if (activeTab !== 'all' && asset.type !== activeTab) return false
    if (showFavoritesOnly && !asset.isFavorite) return false
    // 安全检查：防止 params 为空导致报错
    if (searchQuery && !asset.params?.prompt?.toLowerCase().includes(searchQuery.toLowerCase())) return false
    
    if (startDate) {
      const assetDate = new Date(asset.createdAt)
      const start = new Date(startDate)
      if (assetDate < start) return false
    }
    if (endDate) {
      const assetDate = new Date(asset.createdAt)
      const end = new Date(endDate)
      end.setHours(23, 59, 59)
      if (assetDate > end) return false
    }

    return true
  })

  const handleRemix = (asset: Asset) => {
    setPreviewAsset(null) 

    let targetRoute = '/text-to-image'
    if (asset.type === 'IMAGE_TO_IMAGE') targetRoute = '/image-to-image'
    else if (asset.type === 'TEXT_TO_VIDEO') targetRoute = '/text-to-video'
    else if (asset.type === 'IMAGE_TO_VIDEO') targetRoute = '/image-to-video'
    
    const params = new URLSearchParams()
    // 注意：这里的取值也要适配新的数据结构
    if (asset.params?.prompt) params.set('prompt', asset.params.prompt)
    if (asset.params?.negativePrompt) params.set('negative_prompt', asset.params.negativePrompt)
    if (asset.params?.seed) params.set('seed', asset.params.seed.toString())
    if (asset.width) params.set('width', asset.width.toString())
    if (asset.height) params.set('height', asset.height.toString())
    if (asset.params?.steps) params.set('steps', asset.params.steps?.toString() || '20')
    if (asset.params?.cfg) params.set('cfg_scale', asset.params.cfg?.toString() || '7')
    if (asset.params?.workflow) params.set('workflow', asset.params.workflow)

    const hasAdvanced = Boolean(
      asset.width ||
      asset.height ||
      asset.params?.steps ||
      asset.params?.cfg ||
      asset.params?.seed
    )
    if (hasAdvanced) params.set('advanced', '1')
    
    router.push(`${targetRoute}?${params.toString()}`)
  }

  const copyPrompt = (text: string) => {
    navigator.clipboard.writeText(text)
    setCopiedPrompt(true)
    setTimeout(() => setCopiedPrompt(false), 2000)
  }

  const forceDownload = async (url: string, filename: string) => {
    if (isDownloading) return
    setIsDownloading(true)
    try {
      const response = await fetch(url, { mode: 'cors', credentials: 'omit' })
      if (!response.ok) throw new Error('Download failed')
      const blob = await response.blob()
      const blobUrl = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = blobUrl
      link.download = filename
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(blobUrl)
    } catch (e) {
      console.error("Download failed, fallback to new tab", e)
      window.open(url, '_blank')
    } finally {
      setIsDownloading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900/50 p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">资产库</h1>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="h-9 gap-2 bg-white dark:bg-slate-900">
                {assetScope === 'personal' ? <User className="w-4 h-4" /> : <Users className="w-4 h-4" />}
                {assetScope === 'personal' ? '个人资产' : '团队资产'}
                <ChevronDown className="w-3 h-3 opacity-50" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem onClick={() => setAssetScope('personal')}><User className="w-4 h-4 mr-2" /> 个人资产</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setAssetScope('team')}><Users className="w-4 h-4 mr-2" /> 团队资产</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="bg-slate-200/50 dark:bg-slate-800 p-1 rounded-lg inline-flex">
           <Button variant="ghost" size="sm" onClick={() => handleMediaTypeChange('IMAGE')} className={cn("h-8 transition-all", currentMediaType === 'IMAGE' ? "bg-white dark:bg-slate-700 shadow-sm text-primary" : "text-slate-500 hover:text-slate-900 dark:hover:text-slate-100")}>
              <ImageIcon className="w-4 h-4 mr-2" /> 图像
           </Button>
           <Button variant="ghost" size="sm" onClick={() => handleMediaTypeChange('VIDEO')} className={cn("h-8 transition-all", currentMediaType === 'VIDEO' ? "bg-white dark:bg-slate-700 shadow-sm text-primary" : "text-slate-500 hover:text-slate-900 dark:hover:text-slate-100")}>
              <Video className="w-4 h-4 mr-2" /> 视频
           </Button>
        </div>
      </div>

      <div className="flex flex-col xl:flex-row gap-4 bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full xl:w-auto min-w-fit">
          <TabsList className="h-10 bg-slate-100 dark:bg-slate-800 w-full xl:w-auto">
            <TabsTrigger value="all">全部</TabsTrigger>
            {currentMediaType === 'IMAGE' ? (
              <>
                <TabsTrigger value="TEXT_TO_IMAGE">文本生图</TabsTrigger>
                <TabsTrigger value="IMAGE_TO_IMAGE">图像转图</TabsTrigger>
              </>
            ) : (
              <>
                <TabsTrigger value="TEXT_TO_VIDEO">文本生视</TabsTrigger>
                <TabsTrigger value="IMAGE_TO_VIDEO">图生视频</TabsTrigger>
              </>
            )}
          </TabsList>
        </Tabs>
        <div className="flex-1 flex flex-col md:flex-row gap-3 xl:ml-auto">
           <div className="flex items-center gap-2 px-3 py-0 bg-slate-100 dark:bg-slate-800 rounded-md border border-slate-200 dark:border-slate-700 h-10 w-full md:w-auto">
              <CalendarIcon className="w-4 h-4 text-slate-400 flex-shrink-0" />
              <input type="date" className="bg-transparent border-none text-xs w-28 focus:ring-0 p-0 text-slate-600 dark:text-slate-300" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              <span className="text-slate-400">-</span>
              <input type="date" className="bg-transparent border-none text-xs w-28 focus:ring-0 p-0 text-slate-600 dark:text-slate-300" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
           </div>
           <div className="relative flex-1">
             <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
             <Input placeholder={currentMediaType === 'IMAGE' ? "搜索 Prompt..." : "搜索视频 Prompt..."} className="pl-9 h-10" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
           </div>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 animate-pulse">
           {[1,2,3,4].map(i => <div key={i} className="bg-slate-200 dark:bg-slate-800 rounded-xl h-64"></div>)}
        </div>
      ) : filteredAssets.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400">
          <LayoutGrid className="w-10 h-10 opacity-20 mb-4" />
          <p>暂无资产</p>
        </div>
      ) : (
        <div className="columns-1 md:columns-2 lg:columns-3 gap-5 space-y-5">
          {filteredAssets.map((asset) => (
            <div 
              key={asset.id} 
              className="break-inside-avoid relative group rounded-xl overflow-hidden bg-slate-200 dark:bg-slate-800 shadow-sm border border-slate-200/50 dark:border-slate-700/50 cursor-pointer transition-all hover:shadow-md"
              onClick={() => setPreviewAsset(asset)}
            >
              {asset.mediaType === 'VIDEO' ? (
                <div className="relative w-full aspect-[4/3] bg-slate-900">
                   <img
                     src={asset.thumbnailUrl}
                     alt={asset.params?.prompt || 'video thumbnail'}
                     className="w-full h-full object-cover"
                     loading="lazy"
                   />
                   {asset.duration && <div className="absolute bottom-2 right-2 px-1.5 py-0.5 bg-black/60 backdrop-blur-sm rounded text-[10px] text-white font-mono border border-white/10">{asset.duration}</div>}
                </div>
              ) : (
                <img
                  src={asset.url}
                  alt={asset.params?.prompt || 'asset'}
                  className="w-full h-auto max-h-72 object-contain bg-slate-100 dark:bg-slate-900"
                  loading="lazy"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-all duration-300 flex flex-col justify-end p-3">
                 <p className="text-white text-xs line-clamp-2 font-medium">{asset.params?.prompt}</p>
                 <div className="flex gap-2 mt-2">
                    <Button 
                      size="sm" 
                      className="h-7 text-[10px] flex-1 bg-white/90 text-black hover:bg-white"
                      onClick={(e) => { e.stopPropagation(); handleRemix(asset) }}
                    >
                      一键同款
                    </Button>
                    <Button 
                      size="sm"
                      variant="destructive" 
                      className="h-7 w-7 p-0 rounded-full"
                      onClick={(e) => { e.stopPropagation(); handleDelete(asset.id) }}
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                 </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 统一详情弹窗 */}
      {previewAsset && (
        <div 
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setPreviewAsset(null)}
        >
          <div className="relative w-full max-w-6xl h-[85vh] bg-black rounded-xl overflow-hidden shadow-2xl flex flex-col md:flex-row border border-white/10" onClick={(e) => e.stopPropagation()}>
            <div className="flex-1 bg-black/50 flex items-center justify-center relative group p-4">
               {previewAsset.mediaType === 'VIDEO' ? (
                 <video src={previewAsset.url} controls autoPlay className="max-h-full max-w-full object-contain shadow-2xl" />
               ) : (
                 <img src={previewAsset.url} alt="Preview" className="max-h-full max-w-full object-contain shadow-2xl" />
               )}
            </div>
            <div className="w-full md:w-96 bg-slate-950 border-l border-white/10 flex flex-col text-slate-100">
               <div className="flex items-center justify-between p-5 border-b border-white/10">
                 <div>
                    <h3 className="font-semibold text-lg">资产详情</h3>
                    <span className="text-xs text-slate-500 font-mono">{new Date(previewAsset.createdAt).toLocaleString()}</span>
                 </div>
                 <div className="flex items-center gap-1">
                   {/* 详情页也加上删除按钮 */}
                   <Button variant="ghost" size="icon" className="hover:bg-red-900/20 text-slate-400 hover:text-red-500 rounded-full h-8 w-8" onClick={() => handleDelete(previewAsset.id)}>
                     <Trash2 className="w-4 h-4" />
                   </Button>
                   <Button variant="ghost" size="icon" onClick={() => setPreviewAsset(null)} className="hover:bg-white/10 rounded-full h-8 w-8 text-slate-400 hover:text-white">
                     <X className="w-5 h-5" />
                   </Button>
                 </div>
               </div>
               <div className="flex-1 overflow-y-auto p-5 space-y-6">
                 <div className="space-y-2">
                   <div className="flex items-center justify-between"><label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Prompt</label><Button variant="ghost" size="icon" className="h-6 w-6 text-slate-500 hover:text-white" onClick={() => copyPrompt(previewAsset.params?.prompt || '')}>{copiedPrompt ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}</Button></div>
                   <div className="p-3 bg-white/5 rounded-lg text-sm leading-relaxed text-slate-300 border border-white/5 font-mono break-words max-h-40 overflow-y-auto">{previewAsset.params?.prompt}</div>
                 </div>
                 
                 {/* 参数显示 */}
                  <div className="grid grid-cols-2 gap-4">
                     <div>
                         <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">类型</label>
                         <span className="text-sm font-mono text-slate-300">{formatTypeLabel(previewAsset.type)}</span>
                     </div>
                     <div>
                         <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">尺寸</label>
                         <span className="text-sm font-mono text-slate-300">{previewAsset.width || '-'} x {previewAsset.height || '-'}</span>
                     </div>
                     <div>
                         <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">Provider</label>
                         <span className="text-sm font-mono text-slate-300">{previewAsset.params?.provider || previewAsset.params?.model || '-'}</span>
                     </div>
                     <div>
                         <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">工作流</label>
                         <span className="text-sm font-mono text-slate-300">{previewAsset.params?.workflow || '-'}</span>
                     </div>
                     {previewAsset.duration && (
                         <div>
                             <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">时长</label>
                             <span className="text-sm font-mono text-slate-300">{previewAsset.duration}</span>
                         </div>
                     )}
                     {previewAsset.params?.seed && (
                         <div>
                             <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">Seed</label>
                             <span className="text-sm font-mono text-slate-300">{previewAsset.params.seed}</span>
                         </div>
                     )}
                     {previewAsset.params?.steps && (
                         <div>
                             <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">Steps</label>
                             <span className="text-sm font-mono text-slate-300">{previewAsset.params.steps}</span>
                         </div>
                     )}
                     {previewAsset.params?.cfg && (
                         <div>
                             <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">CFG</label>
                             <span className="text-sm font-mono text-slate-300">{previewAsset.params.cfg}</span>
                         </div>
                     )}
                  </div>
               </div>
               <div className="p-5 border-t border-white/10 bg-white/5 flex flex-col gap-3">
                  <Button className="w-full bg-primary hover:bg-primary/90 text-white font-medium h-10" onClick={() => handleRemix(previewAsset)}><Palette className="w-4 h-4 mr-2" /> 一键同款</Button>
                  <Button variant="outline" disabled={isDownloading} className="w-full border-white/10 bg-transparent text-slate-300 hover:bg-white/10 hover:text-white h-10" onClick={() => forceDownload(previewAsset.url, `asset-${previewAsset.id}.${previewAsset.mediaType === 'VIDEO' ? 'mp4' : 'png'}`)}>
                    {isDownloading ? '下载中...' : <><Download className="w-4 h-4 mr-2" /> 下载</>}
                  </Button>
               </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
