'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { Toaster } from 'sonner'
import { Navigation } from '@/components/navigation'
import { ProviderList } from '@/components/provider/provider-list'
import { ProviderForm } from '@/components/provider/provider-form'
import { DeleteConfirmDialog } from '@/components/provider/delete-confirm-dialog'
import { ModelSelector } from '@/components/provider/model-selector'
import { useProviders } from '@/hooks'
import { useTranslation } from '@/hooks/useI18n'
import { Provider } from '@/types'
import { X } from 'lucide-react'

export default function ProvidersPage() {
  const { t } = useTranslation()
  const { providers, loading, error, createProvider, updateProvider, deleteProvider, testProvider, refreshProviders } = useProviders()

  const [showForm, setShowForm] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [showModelSelector, setShowModelSelector] = useState(false)
  const [editingProvider, setEditingProvider] = useState<Provider | null>(null)
  const [deletingProvider, setDeletingProvider] = useState<Provider | null>(null)
  const [configuringProvider, setConfiguringProvider] = useState<Provider | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleAddProvider = () => {
    setEditingProvider(null)
    setShowForm(true)
  }

  const handleEditProvider = (provider: Provider) => {
    setEditingProvider(provider)
    setShowForm(true)
  }

  const handleDeleteProvider = (provider: Provider) => {
    setDeletingProvider(provider)
    setShowDeleteDialog(true)
  }

  const handleToggleProvider = async (provider: Provider) => {
    try {
      await updateProvider(provider.id, {
        ...provider,
        enabled: !provider.enabled
      })
      toast.success(`${provider.name} ${provider.enabled ? t('providers.disabled') : t('providers.enabled')}`)
    } catch (error) {
      toast.error(t('providers.failedToToggle'))
    }
  }

  const handleTestProvider = async (providerId: string) => {
    try {
      const result = await testProvider(providerId)
      const provider = providers.find(p => p.id === providerId)
      if (result.success) {
        toast.success(`${provider?.name || providerId} ${t('providers.testSuccess')}`)
      } else {
        toast.error(`${provider?.name || providerId} ${t('providers.testFailed')}: ${result.error}`)
      }
    } catch (error) {
      toast.error(t('providers.failedToTest'))
    }
  }

  const handleFormSubmit = async (providerData: Omit<Provider, 'id'>) => {
    setIsSubmitting(true)
    try {
      if (editingProvider) {
        await updateProvider(editingProvider.id, providerData)
        toast.success(t('provider.form.success.updated', { name: providerData.name }))
      } else {
        await createProvider(providerData)
        toast.success(t('provider.form.success.created', { name: providerData.name }))
      }
      setShowForm(false)
      setEditingProvider(null)
    } catch (error) {
      toast.error(editingProvider ? t('providers.failedToUpdate') : t('providers.failedToCreate'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteConfirm = async () => {
    if (!deletingProvider) return

    setIsSubmitting(true)
    try {
      await deleteProvider(deletingProvider.id)
      toast.success(t('providers.providerDeleted'))
      setShowDeleteDialog(false)
      setDeletingProvider(null)
    } catch (error) {
      toast.error(t('providers.failedToDelete'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleConfigureModels = (provider: Provider) => {
    setConfiguringProvider(provider)
    setShowModelSelector(true)
  }

  const handleModelsChange = async (providerId: string, models: string[]) => {
    const provider = providers.find(p => p.id === providerId)
    if (!provider) return

    try {
      await updateProvider(providerId, {
        ...provider,
        models
      })
      toast.success(t('providers.modelsUpdated'))
    } catch (error) {
      toast.error(t('providers.failedToUpdateModels'))
    }
  }

  const handleModelConfigChange = async (modelId: string, config: any) => {
    // Here you would save the model configuration
    // This might be stored in a separate modelConfigs collection
    console.log('Model config updated:', modelId, config)
    toast.success(t('providers.modelConfigSaved'))
  }

  useEffect(() => {
    // Only refresh providers on initial mount
    refreshProviders()
  }, []) // Remove refreshProviders dependency

  if (error) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="container mx-auto py-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-destructive mb-4">{t('providers.errorLoading')}</h1>
            <p className="text-muted-foreground mb-4">{error}</p>
            <Button onClick={refreshProviders}>
              {t('providers.tryAgain')}
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <div className="container mx-auto py-8">
        <Toaster />
        <ProviderList
          providers={providers}
          onAdd={handleAddProvider}
          onEdit={handleEditProvider}
          onDelete={handleDeleteProvider}
          onToggle={handleToggleProvider}
          onTest={handleTestProvider}
          isLoading={loading}
        />

        {/* Provider Form Dialog */}
        <ProviderForm
          open={showForm}
          onOpenChange={setShowForm}
          provider={editingProvider}
          onSubmit={handleFormSubmit}
          isLoading={isSubmitting}
        />

        {/* Delete Confirmation Dialog */}
        <DeleteConfirmDialog
          open={showDeleteDialog}
          onOpenChange={setShowDeleteDialog}
          provider={deletingProvider}
          onConfirm={handleDeleteConfirm}
          isLoading={isSubmitting}
        />

        {/* Model Selector Dialog */}
        {configuringProvider && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-background rounded-lg shadow-lg max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-xl font-semibold">{t('providers.configureModels')}</h2>
                    <p className="text-muted-foreground">
                      {t('providers.configureModelsDescription', { name: configuringProvider.name })}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowModelSelector(false)}
                    aria-label={t('common.close')}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>

                <ModelSelector
                  providerId={configuringProvider.id}
                  models={configuringProvider.models}
                  selectedModels={configuringProvider.models}
                  onModelsChange={(models) => handleModelsChange(configuringProvider.id, models)}
                  onModelConfigChange={handleModelConfigChange}
                />

                <div className="mt-6 flex justify-end space-x-2">
                  <Button
                    variant="outline"
                    onClick={() => setShowModelSelector(false)}
                  >
                    {t('providers.close')}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}