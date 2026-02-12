'use client'

import { RefreshCw } from 'lucide-react'
import type { UseImageToVideoReturn } from '@/hooks/useImageToVideo'
import { DEFAULT_GENERATION_PARAMS } from '@/types/text-to-image'
import { useTranslation } from '@/hooks/useI18n'

interface WorkflowSelectorProps {
  state: UseImageToVideoReturn
}

export function WorkflowSelector({ state }: WorkflowSelectorProps) {
  const { t } = useTranslation()
  const {
    workflow,
    setWorkflow,
    availableWorkflows,
    isLoadingWorkflows,
    loadWorkflows,
    config
  } = state

  return (
    <div className="border border-border rounded-lg bg-card p-4 space-y-4">
      <div className="flex justify-between items-center mb-1">
        <label htmlFor="workflow" className="block text-sm font-medium text-foreground">
          {t('imageToVideo.advanced.workflow')}
        </label>
        <button
          onClick={() => loadWorkflows()}
          disabled={isLoadingWorkflows || !config.apiUrl || !config.apiKey}
          className="text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1 disabled:opacity-50"
          title={!config.apiUrl || !config.apiKey ? t('imageToVideo.advanced.workflowRefreshTooltip') : t('imageToVideo.advanced.workflowRefresh')}
        >
          <RefreshCw className={`h-3 w-3 ${isLoadingWorkflows ? 'animate-spin' : ''}`} />
          {t('imageToVideo.advanced.workflowRefresh')}
        </button>
      </div>
      <select
        id="workflow"
        value={workflow || DEFAULT_GENERATION_PARAMS.workflow || 'text2video_basic'}
        onChange={(e) => setWorkflow(e.target.value)}
        disabled={isLoadingWorkflows}
        className="w-full px-3 py-2 border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent bg-background text-foreground disabled:opacity-50"
      >
        {availableWorkflows.length > 0 ? (
          availableWorkflows.map((workflowName) => (
            <option key={workflowName} value={workflowName}>
              {workflowName}
            </option>
          ))
        ) : (
          <>
            <option value="text2video_basic">{t('imageToVideo.advanced.workflowDefault')}</option>
            <option value="realistic">{t('imageToVideo.advanced.workflowRealistic')}</option>
            <option value="anime">{t('imageToVideo.advanced.workflowAnime')}</option>
          </>
        )}
      </select>
      <p className="text-xs text-muted-foreground mt-1">
        {!config.apiUrl || !config.apiKey
          ? t('imageToVideo.advanced.workflowHelp')
          : isLoadingWorkflows
            ? t('imageToVideo.advanced.workflowLoading')
            : availableWorkflows.length > 0
              ? t('imageToVideo.advanced.workflowLoaded', { count: availableWorkflows.length })
              : t('imageToVideo.advanced.workflowEmpty')
        }
      </p>
    </div>
  )
}
