'use client'

import { useState, useMemo, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Check, Search, X } from 'lucide-react'
import { useTranslation } from '@/hooks/useI18n'

interface ModelSelectionDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  models: string[]
  selectedModels: string[]
  onConfirm: (models: string[]) => void
  title?: string
  description?: string
}

const MODELS_PER_PAGE = 20

export function ModelSelectionDialog({
  open,
  onOpenChange,
  models,
  selectedModels,
  onConfirm,
  title,
  description,
}: ModelSelectionDialogProps) {
  const { t } = useTranslation()
  const [searchQuery, setSearchQuery] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [tempSelected, setTempSelected] = useState<string[]>(selectedModels)

  // 初始化临时选中状态
  useEffect(() => {
    if (open) {
      setTempSelected([...selectedModels])
      setSearchQuery('')
      setCurrentPage(1)
    }
  }, [open, selectedModels])

  // 过滤模型
  const filteredModels = useMemo(() => {
    if (!searchQuery.trim()) {
      return models
    }
    const query = searchQuery.toLowerCase()
    return models.filter(model => 
      model.toLowerCase().includes(query)
    )
  }, [models, searchQuery])

  // 分页
  const totalPages = Math.ceil(filteredModels.length / MODELS_PER_PAGE)
  const paginatedModels = useMemo(() => {
    const start = (currentPage - 1) * MODELS_PER_PAGE
    const end = start + MODELS_PER_PAGE
    return filteredModels.slice(start, end)
  }, [filteredModels, currentPage])

  // 切换模型选择
  const toggleModel = (model: string) => {
    setTempSelected(prev => {
      if (prev.includes(model)) {
        return prev.filter(m => m !== model)
      } else {
        return [...prev, model]
      }
    })
  }

  // 全选/取消全选当前页
  const toggleSelectAll = () => {
    const allSelected = paginatedModels.every(model => tempSelected.includes(model))
    if (allSelected) {
      setTempSelected(prev => prev.filter(m => !paginatedModels.includes(m)))
    } else {
      setTempSelected(prev => {
        const newSelected = [...prev]
        paginatedModels.forEach(model => {
          if (!newSelected.includes(model)) {
            newSelected.push(model)
          }
        })
        return newSelected
      })
    }
  }

  // 确认选择
  const handleConfirm = () => {
    onConfirm(tempSelected)
    onOpenChange(false)
  }

  // 取消
  const handleCancel = () => {
    setTempSelected([...selectedModels])
    onOpenChange(false)
  }

  const allSelectedOnPage = paginatedModels.length > 0 && 
    paginatedModels.every(model => tempSelected.includes(model))

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>
            {title || t('providers.selectModels')}
          </DialogTitle>
          <DialogDescription>
            {description || t('providers.selectModelsDescription', { 
              total: models.length,
              selected: tempSelected.length 
            })}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-hidden flex flex-col space-y-4">
          {/* 搜索框 */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t('common.search')}
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setCurrentPage(1) // 重置到第一页
              }}
              className="pl-9"
            />
          </div>

          {/* 选中统计 */}
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center space-x-2">
              <Badge variant="secondary">
                {t('providers.modelsSelectedCount', { selected: tempSelected.length, total: models.length })}
              </Badge>
              {searchQuery && (
                <Badge variant="outline">
                  {filteredModels.length} {t('providers.matched')}
                </Badge>
              )}
            </div>
            {paginatedModels.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleSelectAll}
                className="h-7 text-xs"
              >
                {allSelectedOnPage 
                  ? t('providers.deselectAll')
                  : t('providers.selectAll')
                }
              </Button>
            )}
          </div>

          {/* 模型列表 */}
          <div className="flex-1 overflow-y-auto border rounded-lg p-4 space-y-2">
            {paginatedModels.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <p>{searchQuery ? t('providers.noModelsFound') : t('providers.noModels')}</p>
              </div>
            ) : (
              paginatedModels.map((model) => {
                const isSelected = tempSelected.includes(model)
                return (
                  <div
                    key={model}
                    onClick={() => toggleModel(model)}
                    className={`
                      flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-all
                      ${isSelected 
                        ? 'border-primary bg-primary/5' 
                        : 'border-border hover:border-muted-foreground/50 hover:bg-muted/50'
                      }
                    `}
                  >
                    <div className="flex items-center space-x-3 flex-1 min-w-0">
                      <div className={`
                        flex items-center justify-center w-5 h-5 rounded border-2 flex-shrink-0
                        ${isSelected 
                          ? 'border-primary bg-primary' 
                          : 'border-muted-foreground/30'
                        }
                      `}>
                        {isSelected && (
                          <Check className="h-3 w-3 text-primary-foreground" />
                        )}
                      </div>
                      <span className="text-sm font-medium truncate">{model}</span>
                    </div>
                  </div>
                )
              })
            )}
          </div>

          {/* 分页控件 */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between text-sm">
              <div className="text-muted-foreground">
                {t('providers.page')} {currentPage} / {totalPages} {t('providers.pageOf')}
              </div>
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                >
                  {t('common.previous')}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                >
                  {t('common.next')}
                </Button>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleCancel}>
            {t('providers.cancel')}
          </Button>
          <Button onClick={handleConfirm}>
            {t('common.confirm')} ({tempSelected.length})
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

