'use client'

import { useState, useMemo } from 'react'
import { Model, ModelSelection } from '@/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import { Badge } from '@/components/ui/badge'
import { useTranslation } from '@/hooks/useI18n'
import {
  groupModelsByProvider,
  searchModels,
  filterAvailableModels,
  isValidModelId
} from '@/lib/utils/model-utils'

interface ModelSelectorProps {
  selectedModels: string[]
  onSelectionChange: (models: string[]) => void
  models: Model[]
  maxSelections?: number  // 最大选择数量，默认2（用于对比模式）
  placeholder?: string    // 自定义占位符文本
  disabled?: boolean
  allowSearch?: boolean   // 是否允许搜索
}

export function ModelSelector({
  selectedModels,
  onSelectionChange,
  models,
  maxSelections = 2,
  placeholder,
  disabled = false,
  allowSearch = true
}: ModelSelectorProps) {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  // 过滤和搜索模型
  const filteredModels = useMemo(() => {
    let result = filterAvailableModels(models)
    if (searchQuery.trim()) {
      result = searchModels(result, searchQuery)
    }
    return result
  }, [models, searchQuery])

  // 按提供商分组
  const groupedModels = useMemo(() => {
    return groupModelsByProvider(filteredModels)
  }, [filteredModels])

  // 检查模型是否被选中
  const isModelSelected = (modelId: string) => {
    return selectedModels.includes(modelId)
  }

  // 检查是否还能选择更多模型
  const canSelectMore = selectedModels.length < maxSelections

  // 切换模型选择状态
  const handleModelToggle = (modelId: string) => {
    if (!isValidModelId(modelId)) return

    if (isModelSelected(modelId)) {
      // 取消选择
      onSelectionChange(selectedModels.filter(id => id !== modelId))
    } else if (canSelectMore) {
      // 添加选择
      onSelectionChange([...selectedModels, modelId])
    }
  }

  // 获取显示文本
  const getDisplayText = () => {
    if (selectedModels.length === 0) {
      return placeholder || t('chat.model.select.title')
    }

    if (selectedModels.length === 1) {
      const model = models.find(m => m.id === selectedModels[0])
      return model ? model.displayName : (placeholder || t('chat.model.select.title'))
    }

    return t('chat.model.comparison.selected')
  }

  // 获取选中的模型信息
  const getSelectedModelsInfo = () => {
    return selectedModels
      .map(modelId => models.find(m => m.id === modelId))
      .filter(Boolean) as Model[]
  }

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className="min-w-[250px] justify-between"
          disabled={disabled || models.length === 0}
        >
          <span className="truncate">{getDisplayText()}</span>
          <svg className="ml-2 h-4 w-4 shrink-0 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent className="w-80 max-h-96 overflow-y-auto" align="end">
        {models.length === 0 ? (
          <div className="p-4 text-center text-sm text-muted-foreground">
            {t('chat.model.none.available')}
          </div>
        ) : (
          <>
            {/* 搜索框 */}
            {allowSearch && (
              <div className="p-3 border-b">
                <Input
                  placeholder={t('common.search')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-8"
                />
              </div>
            )}

            {/* 模型列表 */}
            {Object.entries(groupedModels).length === 0 ? (
              <div className="p-4 text-center text-sm text-muted-foreground">
                {searchQuery ? '未找到匹配的模型' : '暂无可用模型'}
              </div>
            ) : (
              Object.entries(groupedModels).map(([providerId, providerModels]) => (
                <div key={providerId}>
                  <div className="px-3 py-2 text-xs font-medium text-muted-foreground">
                    {providerModels[0].providerName}
                    <span className="ml-2 text-xs">
                      ({providerModels.filter(m => isModelSelected(m.id)).length}/{providerModels.length})
                    </span>
                  </div>

                  {providerModels.map((model) => {
                    const isSelected = isModelSelected(model.id)
                    const isDisabled = !canSelectMore && !isSelected

                    return (
                      <DropdownMenuItem
                        key={model.id}
                        onClick={() => !isDisabled && handleModelToggle(model.id)}
                        disabled={isDisabled}
                        className={`flex items-center justify-between p-3 cursor-pointer ${
                          isDisabled ? 'opacity-50 cursor-not-allowed' : ''
                        } ${isSelected ? 'bg-accent' : ''}`}
                      >
                        <div className="flex items-center space-x-2 flex-1 min-w-0">
                          {/* 选择指示器 */}
                          <div className={`w-2 h-2 rounded-full flex-shrink-0 ${
                            isSelected ? 'bg-green-500' : 'bg-gray-400'
                          }`} />

                          {/* 模型信息 */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center space-x-2">
                              <span className="font-medium truncate">
                                {model.displayName}
                              </span>
                              {model.isAvailable ? (
                                <Badge variant="secondary" className="text-xs whitespace-nowrap">
                                  {t('chat.model.available')}
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="text-xs whitespace-nowrap">
                                  {t('chat.model.unavailable')}
                                </Badge>
                              )}
                            </div>

                            {/* 模型能力标签 */}
                            {model.capabilities && model.capabilities.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-1">
                                {model.capabilities.slice(0, 3).map((capability) => (
                                  <span
                                    key={capability}
                                    className="inline-block px-1 py-0.5 text-xs bg-blue-100 text-blue-800 rounded dark:bg-blue-900 dark:text-blue-200"
                                  >
                                    {capability}
                                  </span>
                                ))}
                                {model.capabilities.length > 3 && (
                                  <span className="text-xs text-muted-foreground">
                                    +{model.capabilities.length - 3}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* 状态徽章 */}
                        <Badge
                          variant={isSelected ? 'default' : isDisabled ? 'secondary' : 'outline'}
                          className="ml-2 flex-shrink-0 whitespace-nowrap"
                        >
                          {isSelected
                            ? t('chat.model.badge.selected')
                            : isDisabled
                            ? t('chat.model.badge.max')
                            : t('chat.model.badge.select')
                          }
                        </Badge>
                      </DropdownMenuItem>
                    )
                  })}

                  {/* 分组分隔符 */}
                  {providerId !== Object.keys(groupedModels)[Object.keys(groupedModels).length - 1] && (
                    <DropdownMenuSeparator />
                  )}
                </div>
              ))
            )}

            {/* 已选择的模型摘要 */}
            {selectedModels.length > 0 && (
              <>
                <DropdownMenuSeparator />
                <div className="p-3">
                  <div className="text-xs text-muted-foreground mb-2">
                    {t('chat.model.selected.list')}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {getSelectedModelsInfo().map((model) => (
                      <Badge
                        key={model.id}
                        variant="default"
                        className="text-xs cursor-pointer hover:bg-red-500 hover:text-white transition-colors whitespace-nowrap"
                        onClick={() => handleModelToggle(model.id)}
                      >
                        {model.displayName}
                        <span className="ml-1 text-xs opacity-70">
                          {t('chat.model.provider.prefix')} {model.providerName}
                        </span>
                        <svg
                          className="ml-1 w-3 h-3 inline"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </Badge>
                    ))}
                  </div>

                  {selectedModels.length >= maxSelections && (
                    <p className="text-xs text-muted-foreground mt-2">
                      最多可选择 {maxSelections} 个模型进行对比
                    </p>
                  )}
                </div>
              </>
            )}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}