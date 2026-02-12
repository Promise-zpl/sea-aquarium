'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  Plus,
  X,
  Settings,
  Check,
  AlertCircle,
  Loader2,
} from 'lucide-react'
import { useTranslation } from '@/hooks/useI18n'

interface ModelConfig {
  name: string
  enabled: boolean
  temperature?: number
  maxTokens?: number
  topP?: number
  frequencyPenalty?: number
  presencePenalty?: number
}

interface ModelSelectorProps {
  providerId: string
  models: string[]
  selectedModels: string[]
  onModelsChange: (models: string[]) => void
  modelConfigs?: Record<string, ModelConfig>
  onModelConfigChange?: (modelId: string, config: ModelConfig) => void
  disabled?: boolean
}

export function ModelSelector({
  providerId,
  models,
  selectedModels,
  onModelsChange,
  modelConfigs = {},
  onModelConfigChange,
  disabled = false,
}: ModelSelectorProps) {
  const { t } = useTranslation()
  const [showConfigDialog, setShowConfigDialog] = useState(false)
  const [configuringModel, setConfiguringModel] = useState<string | null>(null)
  const [tempConfig, setTempConfig] = useState<ModelConfig>({
    name: '',
    enabled: true,
    temperature: 0.7,
    maxTokens: 2048,
    topP: 1,
    frequencyPenalty: 0,
    presencePenalty: 0,
  })

  const handleModelSelect = (modelId: string) => {
    if (selectedModels.includes(modelId)) {
      onModelsChange(selectedModels.filter(id => id !== modelId))
    } else {
      onModelsChange([...selectedModels, modelId])
    }
  }

  const openModelConfig = (modelId: string) => {
    const existingConfig = modelConfigs[modelId] || {
      name: modelId,
      enabled: true,
      temperature: 0.7,
      maxTokens: 2048,
      topP: 1,
      frequencyPenalty: 0,
      presencePenalty: 0,
    }
    setTempConfig(existingConfig)
    setConfiguringModel(modelId)
    setShowConfigDialog(true)
  }

  const saveModelConfig = () => {
    if (configuringModel && onModelConfigChange) {
      onModelConfigChange(configuringModel, tempConfig)
    }
    setShowConfigDialog(false)
    setConfiguringModel(null)
  }

  const getModelInfo = (modelId: string) => {
    // Extract information from model name
    const lowerName = modelId.toLowerCase()

    if (lowerName.includes('gpt-4')) {
      return {
        type: t('providers.modelType.reasoning'),
        description: t('providers.modelDescription.gpt4'),
        context: '128k tokens',
        cost: '$$$'
      }
    } else if (lowerName.includes('gpt-3.5')) {
      return {
        type: t('providers.modelType.general'),
        description: t('providers.modelDescription.gpt35'),
        context: '16k tokens',
        cost: '$'
      }
    } else if (lowerName.includes('claude-3-opus')) {
      return {
        type: t('providers.modelType.reasoning'),
        description: t('providers.modelDescription.claudeOpus'),
        context: '200k tokens',
        cost: '$$$'
      }
    } else if (lowerName.includes('claude-3-sonnet')) {
      return {
        type: t('providers.modelType.balanced'),
        description: t('providers.modelDescription.claudeSonnet'),
        context: '200k tokens',
        cost: '$$'
      }
    } else if (lowerName.includes('claude-3-haiku')) {
      return {
        type: t('providers.modelType.fast'),
        description: t('providers.modelDescription.claudeHaiku'),
        context: '200k tokens',
        cost: '$'
      }
    } else if (lowerName.includes('gemini-pro')) {
      return {
        type: t('providers.modelType.multimodal'),
        description: t('providers.modelDescription.gemini'),
        context: '32k tokens',
        cost: '$$'
      }
    }

    return {
      type: t('providers.modelType.unknown'),
      description: t('providers.modelDescription.custom'),
      context: t('providers.modelContext.unknown'),
      cost: t('providers.modelContext.unknown')
    }
  }

  const getTypeColor = (type: string) => {
    // Compare with translated strings
    const reasoning = t('providers.modelType.reasoning')
    const general = t('providers.modelType.general')
    const balanced = t('providers.modelType.balanced')
    const fast = t('providers.modelType.fast')
    const multimodal = t('providers.modelType.multimodal')
    
    if (type === reasoning) return 'bg-blue-100 text-blue-800 border-blue-200'
    if (type === general) return 'bg-green-100 text-green-800 border-green-200'
    if (type === balanced) return 'bg-purple-100 text-purple-800 border-purple-200'
    if (type === fast) return 'bg-yellow-100 text-yellow-800 border-yellow-200'
    if (type === multimodal) return 'bg-orange-100 text-orange-800 border-orange-200'
    return 'bg-gray-100 text-gray-800 border-gray-200'
  }

  const getCostColor = (cost: string) => {
    const costLevel = cost.length
    if (costLevel <= 1) return 'text-green-600'
    if (costLevel <= 2) return 'text-yellow-600'
    if (costLevel <= 3) return 'text-orange-600'
    return 'text-red-600'
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">{t('providers.availableModelsTitle')}</h3>
          <p className="text-sm text-muted-foreground">
            {t('providers.selectModelsToEnable')}
          </p>
        </div>
        <div className="text-sm text-muted-foreground">
          {t('providers.modelsSelectedCount', { selected: selectedModels.length, total: models.length })}
        </div>
      </div>

      <div className="grid gap-3">
        {models.map((model) => {
          const isSelected = selectedModels.includes(model)
          const modelInfo = getModelInfo(model)
          const config = modelConfigs[model]

          return (
            <div
              key={model}
              className={`border rounded-lg p-4 transition-all cursor-pointer ${
                isSelected
                  ? 'border-primary bg-primary/5'
                  : 'border-border hover:border-muted-foreground/50'
              } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
              onClick={() => !disabled && handleModelSelect(model)}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1 space-y-2">
                  <div className="flex items-center space-x-2">
                    <h4 className="font-medium">{model}</h4>
                    <Badge variant="outline" className={getTypeColor(modelInfo.type)}>
                      {modelInfo.type}
                    </Badge>
                    {config && (
                      <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                        <Settings className="h-3 w-3 mr-1" />
                        {t('providers.modelsUpdated')}
                      </Badge>
                    )}
                  </div>

                  <p className="text-sm text-muted-foreground">
                    {modelInfo.description}
                  </p>

                  <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                    <span>{t('providers.contextLabel')}: {modelInfo.context}</span>
                    <span className={getCostColor(modelInfo.cost)}>
                      {t('providers.costLabel')}: {modelInfo.cost}
                    </span>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  {isSelected && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation()
                        openModelConfig(model)
                      }}
                      className="h-8 w-8 p-0"
                    >
                      <Settings className="h-4 w-4" />
                    </Button>
                  )}

                  <div className="flex items-center justify-center w-6 h-6 rounded-full border-2">
                    {isSelected ? (
                      <Check className="h-4 w-4 text-primary" />
                    ) : (
                      <div className="w-3 h-3" />
                    )}
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {selectedModels.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          <AlertCircle className="h-8 w-8 mx-auto mb-2" />
          <p>{t('providers.noModelSelected')}</p>
          <p className="text-sm">{t('providers.selectModels')}</p>
        </div>
      )}

      {/* Model Configuration Dialog */}
      <Dialog open={showConfigDialog} onOpenChange={setShowConfigDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{t('providers.modelSettings')}</DialogTitle>
            <DialogDescription>
              {t('providers.configureModelsDescription', { name: configuringModel || '' })}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <Switch
                id="model-enabled"
                checked={tempConfig.enabled}
                onCheckedChange={(checked) =>
                  setTempConfig(prev => ({ ...prev, enabled: checked }))
                }
              />
              <Label htmlFor="model-enabled">{t('providers.enabled')}</Label>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="temperature">{t('providers.temperature')}</Label>
                <Input
                  id="temperature"
                  type="number"
                  min="0"
                  max="2"
                  step="0.1"
                  value={tempConfig.temperature}
                  onChange={(e) =>
                    setTempConfig(prev => ({
                      ...prev,
                      temperature: parseFloat(e.target.value) || 0
                    }))
                  }
                />
                <p className="text-xs text-muted-foreground">
                  {t('providers.temperatureDescription')}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="maxTokens">{t('providers.maxTokens')}</Label>
                <Input
                  id="maxTokens"
                  type="number"
                  min="1"
                  max="128000"
                  value={tempConfig.maxTokens}
                  onChange={(e) =>
                    setTempConfig(prev => ({
                      ...prev,
                      maxTokens: parseInt(e.target.value) || 2048
                    }))
                  }
                />
                <p className="text-xs text-muted-foreground">
                  {t('providers.maxTokensDescription')}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="topP">{t('providers.topP')}</Label>
                <Input
                  id="topP"
                  type="number"
                  min="0"
                  max="1"
                  step="0.1"
                  value={tempConfig.topP}
                  onChange={(e) =>
                    setTempConfig(prev => ({
                      ...prev,
                      topP: parseFloat(e.target.value) || 1
                    }))
                  }
                />
                <p className="text-xs text-muted-foreground">
                  {t('providers.topPDescription')}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="frequencyPenalty">{t('providers.frequencyPenalty')}</Label>
                <Input
                  id="frequencyPenalty"
                  type="number"
                  min="-2"
                  max="2"
                  step="0.1"
                  value={tempConfig.frequencyPenalty}
                  onChange={(e) =>
                    setTempConfig(prev => ({
                      ...prev,
                      frequencyPenalty: parseFloat(e.target.value) || 0
                    }))
                  }
                />
                <p className="text-xs text-muted-foreground">
                  {t('providers.frequencyPenaltyDescription')}
                </p>
              </div>

              <div className="space-y-2 col-span-2">
                <Label htmlFor="presencePenalty">{t('providers.presencePenalty')}</Label>
                <Input
                  id="presencePenalty"
                  type="number"
                  min="-2"
                  max="2"
                  step="0.1"
                  value={tempConfig.presencePenalty}
                  onChange={(e) =>
                    setTempConfig(prev => ({
                      ...prev,
                      presencePenalty: parseFloat(e.target.value) || 0
                    }))
                  }
                />
                <p className="text-xs text-muted-foreground">
                  {t('providers.presencePenaltyDescription')}
                </p>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowConfigDialog(false)}
            >
              {t('providers.cancel')}
            </Button>
            <Button onClick={saveModelConfig}>
              {t('providers.saveConfiguration')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}