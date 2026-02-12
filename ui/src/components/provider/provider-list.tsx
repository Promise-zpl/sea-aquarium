'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Plus,
  MoreHorizontal,
  Edit,
  Trash2,
  Power,
  PowerOff,
  Key,
  Server,
  CheckCircle,
  XCircle,
  Clock,
} from 'lucide-react'
import { useTranslation } from '@/hooks/useI18n'
import { Provider } from '@/types'

interface ProviderListProps {
  providers: Provider[]
  onAdd: () => void
  onEdit: (provider: Provider) => void
  onDelete: (provider: Provider) => void
  onToggle: (provider: Provider) => void
  onTest: (providerId: string) => void
  isLoading?: boolean
}

export function ProviderList({
  providers,
  onAdd,
  onEdit,
  onDelete,
  onToggle,
  onTest,
  isLoading = false,
}: ProviderListProps) {
  const { t } = useTranslation()
  const [testingProvider, setTestingProvider] = useState<string | null>(null)

  const handleTest = async (providerId: string) => {
    setTestingProvider(providerId)
    try {
      await onTest(providerId)
    } finally {
      setTestingProvider(null)
    }
  }

  const getStatusIcon = (provider: Provider) => {
    if (testingProvider === provider.id) {
      return <Clock className="h-4 w-4 text-yellow-500 animate-spin" />
    }
    if (provider.enabled) {
      return <CheckCircle className="h-4 w-4 text-green-500" />
    }
    return <XCircle className="h-4 w-4 text-gray-400" />
  }

  const getStatusText = (provider: Provider) => {
    if (testingProvider === provider.id) {
      return t('providers.testing')
    }
    if (provider.enabled) {
      return t('providers.enabled')
    }
    return t('providers.disabled')
  }

  const getStatusColor = (provider: Provider) => {
    if (testingProvider === provider.id) {
      return 'bg-yellow-100 text-yellow-800 border-yellow-200'
    }
    if (provider.enabled) {
      return 'bg-green-100 text-green-800 border-green-200'
    }
    return 'bg-gray-100 text-gray-800 border-gray-200'
  }

  if (providers.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="mb-4">
          <Server className="h-12 w-12 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-medium mb-2">{t('providers.noProviders')}</h3>
        <p className="text-muted-foreground mb-6 max-w-md">
          {t('providers.noProvidersDescription')}
        </p>
        <Button onClick={onAdd} className="flex items-center space-x-2">
          <Plus className="h-4 w-4" />
          <span>{t('providers.addProvider')}</span>
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">{t('providers.title')}</h2>
          <p className="text-muted-foreground">
            {t('providers.description')}
          </p>
        </div>
        <Button onClick={onAdd} className="flex items-center space-x-2">
          <Plus className="h-4 w-4" />
          <span>{t('providers.addProvider')}</span>
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {providers.map((provider) => (
          <Card key={provider.id} className="relative">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-2">
                  <div className="font-semibold">{provider.name}</div>
                  <Badge variant="outline" className={getStatusColor(provider)}>
                    <div className="flex items-center space-x-1">
                      {getStatusIcon(provider)}
                      <span className="text-xs">{getStatusText(provider)}</span>
                    </div>
                  </Badge>
                </div>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onClick={() => handleTest(provider.id)}
                      disabled={testingProvider === provider.id}
                    >
                      <Key className="h-4 w-4 mr-2" />
                      {testingProvider === provider.id ? t('providers.testing') : t('providers.test')}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => onEdit(provider)}>
                      <Edit className="h-4 w-4 mr-2" />
                      {t('providers.edit')}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => onToggle(provider)}
                      className={provider.enabled ? 'text-orange-600' : 'text-green-600'}
                    >
                      {provider.enabled ? (
                        <>
                          <PowerOff className="h-4 w-4 mr-2" />
                          {t('providers.disabled')}
                        </>
                      ) : (
                        <>
                          <Power className="h-4 w-4 mr-2" />
                          {t('providers.enabled')}
                        </>
                      )}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => onDelete(provider)}
                      className="text-destructive focus:text-destructive"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      {t('providers.delete')}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              <div className="text-sm text-muted-foreground">
                {provider.baseUrl}
              </div>
            </CardHeader>

            <CardContent className="pt-0">
              <div className="space-y-3">
                <div>
                  <div className="text-sm font-medium mb-1">{t('providers.models')}</div>
                  <div className="flex flex-wrap gap-1">
                    {provider.models.slice(0, 3).map((model) => (
                      <Badge key={model} variant="secondary" className="text-xs">
                        {model}
                      </Badge>
                    ))}
                    {provider.models.length > 3 && (
                      <Badge variant="secondary" className="text-xs">
                        +{t('providers.moreModels', { count: provider.models.length - 3 })}
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    {provider.models.length === 1 
                      ? t('providers.modelCount', { count: provider.models.length })
                      : t('providers.modelCountPlural', { count: provider.models.length })
                    }
                  </span>
                  <span>
                    {t('providers.apiKeyLabel')}: {provider.apiKey ? '••••••••' : t('providers.apiKeyNotSet')}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {providers.length > 0 && (
        <div className="mt-6 text-center">
          <Button variant="outline" onClick={onAdd} className="flex items-center space-x-2">
            <Plus className="h-4 w-4" />
            <span>{t('providers.addProvider')}</span>
          </Button>
        </div>
      )}
    </div>
  )
}