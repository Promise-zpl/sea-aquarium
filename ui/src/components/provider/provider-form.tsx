'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Loader2,
  Plus,
  X,
  Key,
  Server,
  Check,
  AlertCircle,
} from 'lucide-react'
import { useTranslation } from '@/hooks/useI18n'
import { Provider } from '@/types'
import { ModelSelectionDialog } from './model-selection-dialog'
import { toast } from 'sonner'

interface ProviderFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  provider?: Provider | null
  onSubmit: (provider: Omit<Provider, 'id'>) => Promise<void>
  isLoading?: boolean
}

// COMMON_PROVIDERS will be created inside the component to access translations

const COMMON_MODELS = {
  'https://api.openai.com/v1': [
    'gpt-4',
    'gpt-4-turbo',
    'gpt-3.5-turbo',
    'gpt-3.5-turbo-16k',
  ],
  'https://api.anthropic.com': [
    'claude-3-opus-20240229',
    'claude-3-sonnet-20240229',
    'claude-3-haiku-20240307',
    'claude-2.1',
    'claude-2.0',
  ],
  'https://generativelanguage.googleapis.com/v1': [
    'gemini-pro',
    'gemini-pro-vision',
    'gemini-1.5-pro',
  ],
}

export function ProviderForm({
  open,
  onOpenChange,
  provider,
  onSubmit,
  isLoading = false,
}: ProviderFormProps) {
  const { t } = useTranslation()
  
  // Create COMMON_PROVIDERS inside component to access translations
  const COMMON_PROVIDERS = [
    {
      name: 'OpenAI',
      baseUrl: 'https://api.openai.com/v1',
      description: t('providers.providerType.openai'),
    },
    {
      name: 'Anthropic',
      baseUrl: 'https://api.anthropic.com',
      description: t('providers.providerType.anthropic'),
    },
    {
      name: 'Google AI',
      baseUrl: 'https://generativelanguage.googleapis.com/v1',
      description: t('providers.providerType.google'),
    },
    {
      name: 'Custom',
      baseUrl: '',
      description: t('providers.providerType.custom'),
    },
  ]
  
  const [formData, setFormData] = useState({
    name: '',
    baseUrl: '',
    apiKey: '',
    models: [] as string[],
    enabled: true,
    description: '',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  })

  const [newModel, setNewModel] = useState('')
  const [selectedTemplate, setSelectedTemplate] = useState('')
  const [isFetchingModels, setIsFetchingModels] = useState(false)
  const [testResult, setTestResult] = useState<{
    success: boolean
    message: string
  } | null>(null)
  const [showModelDialog, setShowModelDialog] = useState(false)
  const [fetchedModels, setFetchedModels] = useState<string[]>([])

  useEffect(() => {
    if (provider) {
      setFormData({
        name: provider.name,
        baseUrl: provider.baseUrl,
        apiKey: provider.apiKey,
        models: [...provider.models],
        enabled: provider.enabled,
        description: provider.description || '',
        createdAt: provider.createdAt,
        updatedAt: provider.updatedAt,
      })
    } else {
      // Reset form for new provider
      setFormData({
        name: '',
        baseUrl: '',
        apiKey: '',
        models: [],
        enabled: true,
        description: '',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      })
      setSelectedTemplate('')
      setNewModel('')
      setTestResult(null)
    }
  }, [provider, open])

  const handleTemplateSelect = (template: string) => {
    const selected = COMMON_PROVIDERS.find(p => p.name === template)
    if (selected) {
      setFormData(prev => ({
        ...prev,
        name: selected.name,
        baseUrl: selected.baseUrl,
      }))
      setSelectedTemplate(template)

      // Auto-fill common models
      if (selected.baseUrl && COMMON_MODELS[selected.baseUrl as keyof typeof COMMON_MODELS]) {
        setFormData(prev => ({
          ...prev,
          models: COMMON_MODELS[selected.baseUrl as keyof typeof COMMON_MODELS],
        }))
      }
    }
  }

  const addModel = () => {
    if (newModel.trim() && !formData.models.includes(newModel.trim())) {
      setFormData(prev => ({
        ...prev,
        models: [...prev.models, newModel.trim()],
      }))
      setNewModel('')
    }
  }

  const removeModel = (model: string) => {
    setFormData(prev => ({
      ...prev,
      models: prev.models.filter(m => m !== model),
    }))
  }

  const fetchModels = async () => {
    if (!formData.baseUrl || !formData.apiKey) return

    setIsFetchingModels(true)
    setTestResult(null)

    try {
      const response = await fetch('/api/providers/fetch-models', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          baseUrl: formData.baseUrl,
          apiKey: formData.apiKey,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        const models = data.models || []
        
        // 如果模型列表为空，提示用户手动添加
        if (models.length === 0 || (models.length === 1 && models[0] === '')) {
          toast.warning(
            t('providers.noModelsFetched'),
            {
              description: t('providers.pleaseAddManually'),
            }
          )
          setTestResult({
            success: false,
            message: t('providers.noModelsFetched'),
          })
          return
        }

        // 过滤掉空字符串
        const validModels = models.filter((m: string) => m && m.trim() !== '')

        if (validModels.length === 0) {
          toast.warning(
            t('providers.noModelsFetched'),
            {
              description: t('providers.pleaseAddManually'),
            }
          )
          setTestResult({
            success: false,
            message: t('providers.noModelsFetched'),
          })
          return
        }

        // 如果模型数量较多（超过10个），使用对话框选择
        if (validModels.length > 10) {
          setFetchedModels(validModels)
          setShowModelDialog(true)
          setTestResult({
            success: true,
            message: `${validModels.length} ${t('providers.modelsFound')}`,
          })
        } else {
          // 模型数量较少，直接添加
          setFormData(prev => ({
            ...prev,
            models: [...new Set([...prev.models, ...validModels])], // 合并并去重
          }))
          setTestResult({
            success: true,
            message: `${validModels.length} ${t('providers.modelsAdded')}`,
          })
          toast.success(
            t('providers.modelsFetchedSuccess'),
            {
              description: `${validModels.length} ${t('providers.modelsAdded')}`,
            }
          )
        }
      } else {
        const error = await response.json()
        setTestResult({
          success: false,
          message: error.error || t('providers.error.fetchModelsFailed'),
        })
        toast.error(
          t('providers.fetchModelsFailed'),
          {
            description: error.error || t('providers.error.fetchModelsFailed'),
          }
        )
      }
    } catch (error) {
      setTestResult({
        success: false,
        message: t('providers.error.networkErrorDescription'),
      })
      toast.error(
        t('providers.networkError'),
        {
          description: t('providers.error.networkErrorDescription'),
        }
      )
    } finally {
      setIsFetchingModels(false)
    }
  }

  // 处理模型选择对话框确认
  const handleModelDialogConfirm = (selectedModels: string[]) => {
    setFormData(prev => ({
      ...prev,
      models: [...new Set([...prev.models, ...selectedModels])], // 合并并去重
    }))
    setShowModelDialog(false)
    toast.success(
      t('providers.modelsFetchedSuccess'),
      {
        description: `${selectedModels.length} ${t('providers.modelsSelected')}`,
      }
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.name.trim() || !formData.baseUrl.trim()) {
      return
    }

    try {
      const submitData = {
        ...formData,
        updatedAt: Date.now(),
        createdAt: isEdit ? formData.createdAt : Date.now(),
      }
      await onSubmit(submitData)
      onOpenChange(false)
    } catch (error) {
      console.error('Failed to save provider:', error)
    }
  }

  const isEdit = !!provider

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>
            {t(isEdit ? 'provider.form.title.edit' : 'provider.form.title.add')}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? t('providers.providerSettings')
              : t('providers.noProvidersDescription')}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Provider Template Selection */}
          {!isEdit && (
            <div className="space-y-2">
              <Label>{t('providers.addProvider')}</Label>
              <Select value={selectedTemplate} onValueChange={handleTemplateSelect}>
                <SelectTrigger>
                  <SelectValue placeholder={t('providers.chooseProviderTemplate')} />
                </SelectTrigger>
                <SelectContent>
                  {COMMON_PROVIDERS.map((template) => (
                    <SelectItem key={template.name} value={template.name}>
                      <div>
                        <div className="font-medium">{template.name}</div>
                        <div className="text-sm text-muted-foreground">
                          {template.description}
                        </div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">{t('provider.form.name.label')}</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder={t('provider.form.name.placeholder')}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="baseUrl">{t('provider.form.baseUrl.label')}</Label>
              <Input
                id="baseUrl"
                value={formData.baseUrl}
                onChange={(e) => setFormData(prev => ({ ...prev, baseUrl: e.target.value }))}
                placeholder={t('provider.form.baseUrl.placeholder')}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="apiKey">{t('provider.form.apiKey.label')}</Label>
            <div className="flex space-x-2">
              <Input
                id="apiKey"
                type="password"
                value={formData.apiKey}
                onChange={(e) => setFormData(prev => ({ ...prev, apiKey: e.target.value }))}
                placeholder={t('provider.form.apiKey.placeholder')}
                className="flex-1"
              />
              <Button
                type="button"
                variant="outline"
                onClick={fetchModels}
                disabled={!formData.baseUrl || !formData.apiKey || isFetchingModels}
                className="flex items-center space-x-2"
              >
                {isFetchingModels ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Key className="h-4 w-4" />
                )}
                <span>{t('providers.selectModels')}</span>
              </Button>
            </div>
            {testResult && (
              <div className={`flex items-center space-x-2 text-sm ${
                testResult.success ? 'text-green-600' : 'text-red-600'
              }`}>
                {testResult.success ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <AlertCircle className="h-4 w-4" />
                )}
                <span>{testResult.message}</span>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label>{t('providers.models')}</Label>
            <div className="flex flex-wrap gap-2 mb-2">
              {formData.models.map((model) => (
                <Badge key={model} variant="secondary" className="flex items-center space-x-1">
                  <span>{model}</span>
                  <button
                    type="button"
                    onClick={() => removeModel(model)}
                    className="ml-1 hover:text-destructive"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
            <div className="flex space-x-2">
              <Input
                value={newModel}
                onChange={(e) => setNewModel(e.target.value)}
                placeholder={t('providers.searchModels')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    addModel()
                  }
                }}
              />
              <Button
                type="button"
                variant="outline"
                onClick={addModel}
                disabled={!newModel.trim()}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">{t('providers.form.description.label')}</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder={t('providers.form.description.placeholder')}
              rows={2}
            />
          </div>

          <div className="flex items-center space-x-2">
            <Switch
              id="enabled"
              checked={formData.enabled}
              onCheckedChange={(checked) => setFormData(prev => ({ ...prev, enabled: checked }))}
            />
            <Label htmlFor="enabled">{t('providers.enabled')}</Label>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
            >
              {t('providers.cancel')}
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {t(isEdit ? 'provider.form.updateProvider' : 'provider.form.addProvider')}
            </Button>
          </DialogFooter>
        </form>

        {/* 模型选择对话框 */}
        <ModelSelectionDialog
          open={showModelDialog}
          onOpenChange={setShowModelDialog}
          models={fetchedModels}
          selectedModels={[]}
          onConfirm={handleModelDialogConfirm}
          title={t('providers.selectModelsToAdd')}
          description={t('providers.selectModelsDescription', { 
            total: fetchedModels.length,
            selected: 0 
          })}
        />
      </DialogContent>
    </Dialog>
  )
}