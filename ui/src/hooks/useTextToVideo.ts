import { useState, useEffect, useCallback, useRef } from 'react'
import { textToVideoStorage } from '@/lib/storage/text-to-video-storage'
import type {
  TextToVideoConfig,
  TextToVideoGeneration,
  TextToVideoGenerationParams,
  TextToVideoStatus
} from '@/types/text-to-video'
import {
  DEFAULT_GENERATION_PARAMS
} from '@/types/text-to-image'
import type { ImageFormat } from '@/types/text-to-image'

export function useTextToVideo() {
  // 添加 hook 实例 ID，用于追踪 hook 是否被重新创建
  const hookInstanceId = useRef(`hook_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`)
  console.log(`[useTextToVideo] Hook 实例创建/更新，ID: ${hookInstanceId.current}`)
  
  const [config, setConfig] = useState<TextToVideoConfig>({
    apiUrl: '',
    apiKey: ''
  })
  const [generations, setGenerations] = useState<TextToVideoGeneration[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isInitializing, setIsInitializing] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Basic parameters
  const [prompt, setPrompt] = useState('')
  const [negativePrompt, setNegativePrompt] = useState('')

  // Advanced parameters
  const [workflow, setWorkflow] = useState(DEFAULT_GENERATION_PARAMS.workflow || 'default')
  const [width, setWidth] = useState<number | undefined>(DEFAULT_GENERATION_PARAMS.width ?? 512)
  const [height, setHeight] = useState<number | undefined>(DEFAULT_GENERATION_PARAMS.height ?? 512)
  const [steps, setSteps] = useState(DEFAULT_GENERATION_PARAMS.steps || 20)
  const [cfgScale, setCfgScale] = useState(DEFAULT_GENERATION_PARAMS.cfgScale || 7.0)
  const [seed, setSeed] = useState(DEFAULT_GENERATION_PARAMS.seed || -1)
  const [samplerName, setSamplerName] = useState(DEFAULT_GENERATION_PARAMS.samplerName || 'euler')
  const [batchSize, setBatchSize] = useState(DEFAULT_GENERATION_PARAMS.batchSize || 1)
  const [outputFormat, setOutputFormat] = useState<ImageFormat>(DEFAULT_GENERATION_PARAMS.outputFormat || 'png')
  const [overrideWorkflowSettings, setOverrideWorkflowSettingsState] = useState(false)

  
  // Workflows state
  const [availableWorkflows, setAvailableWorkflows] = useState<string[]>([])
  const [isLoadingWorkflows, setIsLoadingWorkflows] = useState(false)

  // Ref for tracking polling
  const pollingIntervalsRef = useRef<Map<string, NodeJS.Timeout>>(new Map())

  // Refs for always-up-to-date state values
  const widthRef = useRef<number>(DEFAULT_GENERATION_PARAMS.width ?? 512)
  const heightRef = useRef<number>(DEFAULT_GENERATION_PARAMS.height ?? 512)
  const stepsRef = useRef(steps)
  const cfgScaleRef = useRef(cfgScale)
  const seedRef = useRef(seed)
  const samplerNameRef = useRef(samplerName)
  const batchSizeRef = useRef(batchSize)
  const outputFormatRef = useRef(outputFormat)
  const promptRef = useRef(prompt)
  const negativePromptRef = useRef(negativePrompt)
  const workflowRef = useRef(workflow)
  const overrideWorkflowSettingsRef = useRef(overrideWorkflowSettings)

  useEffect(() => {
    stepsRef.current = steps
  }, [steps])

  useEffect(() => {
    cfgScaleRef.current = cfgScale
  }, [cfgScale])

  useEffect(() => {
    seedRef.current = seed
  }, [seed])

  useEffect(() => {
    samplerNameRef.current = samplerName
  }, [samplerName])

  useEffect(() => {
    batchSizeRef.current = batchSize
  }, [batchSize])

  useEffect(() => {
    outputFormatRef.current = outputFormat
  }, [outputFormat])

  useEffect(() => {
    promptRef.current = prompt
  }, [prompt])

  useEffect(() => {
    negativePromptRef.current = negativePrompt
  }, [negativePrompt])

  useEffect(() => {
    workflowRef.current = workflow
  }, [workflow])

  useEffect(() => {
    overrideWorkflowSettingsRef.current = overrideWorkflowSettings
  }, [overrideWorkflowSettings])

  // 创建包装的 setWorkflow 函数，确保在更新状态的同时立即更新 ref
  const setWorkflowWithRef = useCallback((value: string) => {
    workflowRef.current = value
    setWorkflow(value)
    console.log(`[setWorkflowWithRef] 🔵 更新 workflow:`, { 
      inputValue: value, 
      refValue: workflowRef.current,
      timestamp: Date.now()
    })
  }, [])

  const setOverrideWorkflowSettingsWithRef = useCallback((value: boolean) => {
    overrideWorkflowSettingsRef.current = value
    setOverrideWorkflowSettingsState(value)
  }, [])

  // Load config and generations on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        // Load config
        const savedConfig = await textToVideoStorage.getConfig()
        setConfig(savedConfig)

        // 👇👇👇【修改：从 API 加载，实现账号隔离】👇👇👇
        try {
          const response = await fetch('/api/text-to-video/generate', {
             method: 'GET',
             headers: { 'Content-Type': 'application/json' }
          })

          if (response.ok) {
             const result = await response.json()
             if (result.success && Array.isArray(result.data)) {
               const dbGenerations = result.data.map((item: any) => ({
                  id: item.id,
                  jobId: item.jobId,
                  prompt: item.prompt,
                  resultVideo: item.resultVideo || '', // MinIO 地址
                  thumbnailUrl: item.thumbnailUrl || undefined,
                  status: item.status,
                  timestamp: new Date(item.createdAt).getTime(),
                  metadata: item.metadata || {},
                  negativePrompt: '',
                }))
               console.log('[useTextToVideo] 已从数据库同步历史记录:', dbGenerations.length)
               setGenerations(dbGenerations)
             }
          }
        } catch (apiError) {
           console.error('[useTextToVideo] 加载云端记录失败:', apiError)
        }
        // 👆👆👆【修改结束】👆👆👆
      } catch (error) {
        console.error('Failed to load text-to-video data:', error)
        setError('Failed to load saved data')
      } finally {
        setIsInitializing(false)
      }
    }

    loadData()
  }, [])

  // Load workflows from API
  const loadWorkflows = useCallback(async (overrideConfig?: TextToVideoConfig) => {
    // 使用传入的配置或当前配置
    const configToUse = overrideConfig || config
    
    if (!configToUse.apiUrl || !configToUse.apiKey) {
      setError('Please configure API settings first')
      return
    }

    setIsLoadingWorkflows(true)
    setError(null)

    try {
      const response = await fetch(`/api/workflows?apiUrl=${encodeURIComponent(configToUse.apiUrl)}&apiKey=${encodeURIComponent(configToUse.apiKey)}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error(`Failed to fetch workflows: ${response.status}`)
      }

      const data = await response.json()

      if (data.success && data.workflows) {
        // 过滤并规范化工作流名称，只显示 text2video_ 开头的
        const workflows = Array.isArray(data.workflows)
          ? data.workflows.filter((w: unknown) => typeof w === 'string' && w.trim().length > 0 && w.startsWith('text2video_'))
          : []

        setAvailableWorkflows(workflows)

        // 使用 ref 获取最新的工作流值，避免闭包问题
        const currentWorkflow = workflowRef.current
        // 如果当前工作流不在列表中，则选择第一个工作流
        if (workflows.length > 0 && currentWorkflow && !workflows.includes(currentWorkflow)) {
          console.log(`[loadWorkflows] 当前工作流 ${currentWorkflow} 不在列表中，切换到第一个工作流: ${workflows[0]}`)
          setWorkflowWithRef(workflows[0])
        } else if (workflows.length > 0 && !currentWorkflow) {
          // 如果没有当前工作流，选择第一个
          console.log(`[loadWorkflows] 没有当前工作流，选择第一个: ${workflows[0]}`)
          setWorkflowWithRef(workflows[0])
        } else {
          console.log(`[loadWorkflows] 保持当前工作流: ${currentWorkflow}`)
        }

        console.log(`Loaded ${workflows.length} workflows`)
      } else {
        console.warn('Failed to load workflows, keeping current workflow:', data.error)
        setAvailableWorkflows([])
      }
    } catch (error) {
      console.error('Failed to load workflows:', error)
      setError(error instanceof Error ? error.message : 'Failed to load workflows')
      setAvailableWorkflows([])
    } finally {
      setIsLoadingWorkflows(false)
    }
  }, [config.apiUrl, config.apiKey])

  // Load workflows when config is updated
  useEffect(() => {
    if (config.apiUrl && config.apiKey) {
      loadWorkflows()
    } else {
      // Clear workflows when API config is removed
      setAvailableWorkflows([])
    }
  }, [config.apiUrl, config.apiKey, loadWorkflows])

  // Ensure workflow is always valid when availableWorkflows changes
  useEffect(() => {
    if (availableWorkflows.length > 0) {
      if (!workflow || !availableWorkflows.includes(workflow)) {
        console.log(`[useEffect] 工作流无效或为空 (当前: ${workflow})，设置为第一个: ${availableWorkflows[0]}`)
        setWorkflowWithRef(availableWorkflows[0])
      } else {
        console.log(`[useEffect] 保持当前工作流: ${workflow}`)
      }
    }
  }, [availableWorkflows, workflow, setWorkflowWithRef])

  // Cleanup polling intervals on unmount
  useEffect(() => {
    return () => {
      pollingIntervalsRef.current.forEach(interval => clearInterval(interval))
      pollingIntervalsRef.current.clear()
    }
  }, [])

  // Save config
  const saveConfig = useCallback(async (newConfig: TextToVideoConfig) => {
    try {
      await textToVideoStorage.saveConfig(newConfig)
      setConfig(newConfig)
      setError(null)

      // 当API配置更新时，自动加载工作流
      if (newConfig.apiUrl && newConfig.apiKey) {
        loadWorkflows(newConfig)
      }
    } catch (error) {
      console.error('Failed to save config:', error)
      setError('Failed to save API configuration')
    }
  }, [loadWorkflows])

  // Poll job status
  // 增加 dbGenerationId 参数
  const pollJobStatus = useCallback(async (jobId: string, generationId: string, dbGenerationId?: string) => {
    try {
      const response = await fetch(`/api/text-to-video/status/${jobId}?apiUrl=${encodeURIComponent(config.apiUrl)}&apiKey=${encodeURIComponent(config.apiKey)}&generationId=${dbGenerationId || ''}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error(`Status check failed: ${response.status}`)
      }

      const data = await response.json()

      console.log(`[pollJobStatus] API response received:`, {
        jobId,
        data,
        hasVideo: !!data.video,
        hasImages: !!data.images && data.images.length > 0
      })

      // Process video URL - check both video field and images/files array
      // API might return video in files/images array or a separate video field
      let processedVideo = data.video || ''
      if (!processedVideo && data.images && data.images.length > 0) {
        // If no video field, use first item from images array
        processedVideo = data.images[0]
      }
      
      // Add API URL prefix if it is a relative path
      if (processedVideo && processedVideo.startsWith('/')) {
        const baseUrl = config.apiUrl.replace(/\/$/, '')
        processedVideo = `${baseUrl}${processedVideo}`
      }

      // Find the current generation before updating
      const currentGeneration = generations.find(gen => gen.id === generationId)

      // Update generation with new status
      setGenerations(prev => prev.map(gen =>
        gen.id === generationId
          ? {
              ...gen,
              status: data.status,
              jobId: data.job_id || gen.jobId, // 更新 job_id（可能从 prompt_id 映射而来）
              progress: data.progress,
              currentStep: data.current_step,
              totalSteps: data.total_steps,
              message: data.message,
              resultVideo: processedVideo,
              error: data.error,
              elapsedTime: data.elapsed_time,
              estimatedTime: data.estimated_time
            }
          : gen
      ))

      // If completed (new API field) or status is completed, success, failed, or cancelled, stop polling and save to storage
      const isCompleted = data.completed === true || data.status === 'completed' || data.status === 'success' || data.status === 'failed' || data.status === 'cancelled'
      
      if (isCompleted) {
        const interval = pollingIntervalsRef.current.get(jobId)
        if (interval) {
          clearInterval(interval)
          pollingIntervalsRef.current.delete(jobId)
        }

        // Handle success/completed status with no video
        let finalStatus = data.status
        let finalError = data.error

        // 如果新API返回 completed=true 但状态不是 success，映射为 completed
        if (data.completed === true && data.status !== 'success' && data.status !== 'failed' && data.status !== 'cancelled') {
          finalStatus = 'completed'
        }

        if ((data.status === 'success' || data.completed === true) && !processedVideo) {
          finalStatus = 'failed'
          finalError = 'Video generation completed successfully, but no video was returned. Please try again.'
        }

        // Save final generation to storage
        if (currentGeneration) {
          await textToVideoStorage.saveGeneration({
            ...currentGeneration,
            status: finalStatus as TextToVideoStatus,
            progress: data.progress,
            currentStep: data.current_step,
            totalSteps: data.total_steps,
            message: data.message,
            resultVideo: processedVideo,
            error: finalError,
            elapsedTime: data.elapsed_time,
            estimatedTime: data.estimated_time
          })
        }

        setIsLoading(false)
      }
    } catch (error) {
      console.error('Failed to poll job status:', error)

      // Update generation with error
      setGenerations(prev => prev.map(gen =>
        gen.id === generationId
          ? { ...gen, status: 'failed', error: error instanceof Error ? error.message : 'Unknown error' }
          : gen
      ))

      // Stop polling on error
      const interval = pollingIntervalsRef.current.get(jobId)
      if (interval) {
        clearInterval(interval)
        pollingIntervalsRef.current.delete(jobId)
      }

      setIsLoading(false)
    }
  }, [generations, config.apiUrl, config.apiKey])

  // Generate video using API
  const generateVideo = useCallback(async () => {
    if (!config.apiUrl || !config.apiKey) {
      setError('Please configure API settings first')
      return
    }

    // 使用 refs 获取最新值进行验证
    const currentPromptValue = promptRef.current.trim()
    
    // 优先从 DOM 读取工作流值
    let currentWorkflowValue = ''
    if (typeof document !== 'undefined') {
      const workflowSelect = document.getElementById('workflow') as HTMLSelectElement
      if (workflowSelect && workflowSelect.value) {
        const domWorkflow = workflowSelect.value.trim()
        if (domWorkflow) {
          currentWorkflowValue = domWorkflow
          if (workflowRef.current !== domWorkflow) {
            console.log(`[generateVideo] 🔧 从 DOM 读取工作流值: ${domWorkflow}`)
            workflowRef.current = domWorkflow
          }
        }
      }
    }
    
    // 如果从 DOM 读取失败，尝试使用 ref 值
    if (!currentWorkflowValue) {
      currentWorkflowValue = (workflowRef.current && workflowRef.current.trim()) || ''
    }
    
    // 如果 ref 值也没有，最后尝试使用状态值
    if (!currentWorkflowValue && workflow && workflow.trim()) {
      currentWorkflowValue = workflow.trim()
      workflowRef.current = workflow
    }

    if (!currentPromptValue) {
      setError('Please enter a prompt')
      return
    }

    if (!currentWorkflowValue) {
      setError('Please select a workflow')
      return
    }

    setIsLoading(true)
    setError(null)

    const generationId = `gen_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

    // 使用 refs 获取最新的状态值
    let currentWidth = widthRef.current
    let currentHeight = heightRef.current
    
    // 如果 refs 是默认值，尝试从 DOM 或 state 读取
    if (currentWidth === 512 && currentHeight === 512) {
      if (typeof document !== 'undefined') {
        const widthInput = document.getElementById('width') as HTMLInputElement
        const heightInput = document.getElementById('height') as HTMLInputElement
        if (widthInput && widthInput.value) {
          const domWidth = parseInt(widthInput.value, 10)
          if (!isNaN(domWidth) && domWidth !== 512) {
            widthRef.current = domWidth
            currentWidth = domWidth
          }
        }
        if (heightInput && heightInput.value) {
          const domHeight = parseInt(heightInput.value, 10)
          if (!isNaN(domHeight) && domHeight !== 512) {
            heightRef.current = domHeight
            currentHeight = domHeight
          }
        }
      }
      
      if (width && width !== 512) {
        widthRef.current = width
        currentWidth = width
      }
      if (height && height !== 512) {
        heightRef.current = height
        currentHeight = height
      }
    }
    
    const currentSteps = stepsRef.current ?? DEFAULT_GENERATION_PARAMS.steps ?? 20
    const currentCfgScale = cfgScaleRef.current ?? DEFAULT_GENERATION_PARAMS.cfgScale ?? 7.0
    const currentSeed = seedRef.current !== undefined ? seedRef.current : (DEFAULT_GENERATION_PARAMS.seed ?? -1)
    const currentSamplerName = samplerNameRef.current ?? DEFAULT_GENERATION_PARAMS.samplerName ?? 'euler'
    const currentBatchSize = batchSizeRef.current ?? DEFAULT_GENERATION_PARAMS.batchSize ?? 1
    const currentOutputFormat = outputFormatRef.current ?? DEFAULT_GENERATION_PARAMS.outputFormat ?? 'png'
    const currentPrompt = promptRef.current.trim()
    const currentNegativePrompt = negativePromptRef.current?.trim() || undefined
    const currentWorkflow = currentWorkflowValue

    // Create initial generation record
    const newGeneration: TextToVideoGeneration = {
      id: generationId,
      prompt: currentPrompt,
      negativePrompt: currentNegativePrompt,
      resultVideo: '',
      timestamp: Date.now(),
      status: 'pending',
      metadata: {
        workflow: currentWorkflow,
        width: currentWidth,
        height: currentHeight,
        steps: currentSteps,
        cfgScale: currentCfgScale,
        seed: currentSeed === -1 ? undefined : currentSeed,
        samplerName: currentSamplerName,
        batchSize: currentBatchSize,
        outputFormat: currentOutputFormat
      }
    }

    // Add to generations immediately
    setGenerations(prev => [newGeneration, ...prev])

    try {
      const requestData: any = {
        apiUrl: config.apiUrl,
        apiKey: config.apiKey,
        prompt: currentPrompt,
        negativePrompt: currentNegativePrompt,
        workflow: currentWorkflow
      }

      const shouldOverrideWorkflow = overrideWorkflowSettingsRef.current

      // 如果选择了覆盖工作流的高级设置，则传递所有高级设置参数
      // 否则只传递 workflow，不传递其他高级设置参数
      if (shouldOverrideWorkflow) {
        requestData.width = currentWidth
        requestData.height = currentHeight
        requestData.steps = currentSteps
        requestData.cfgScale = currentCfgScale
        requestData.seed = currentSeed === -1 ? -1 : currentSeed
        requestData.samplerName = currentSamplerName
        requestData.batchSize = currentBatchSize
        requestData.outputFormat = currentOutputFormat

        // 只有在覆盖工作流高级设置时才验证宽高，避免未启用情况下的 undefined 报错
        if (typeof requestData.width !== 'number' || requestData.width < 64 || requestData.width > 2048) {
          console.log(`[generateVideo] ❌ 无效的 width 值:`, requestData.width)
          throw new Error(`Invalid width: ${requestData.width}. Must be between 64 and 2048.`)
        }
        if (typeof requestData.height !== 'number' || requestData.height < 64 || requestData.height > 2048) {
          console.log(`[generateVideo] ❌ 无效的 height 值:`, requestData.height)
          throw new Error(`Invalid height: ${requestData.height}. Must be between 64 and 2048.`)
        }
      }

      console.log(`[generateVideo] 🚀 发送请求到: /api/text-to-video/generate`)
      
      // Call generation API
      const response = await fetch('/api/text-to-video/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData)
      })

      if (!response.ok) {
        throw new Error(`Generation failed: ${response.status} ${response.statusText}`)
      }

      const data = await response.json()

      if (data.success && data.job_id) {
        // Update generation with job ID
        setGenerations(prev => prev.map(gen =>
          gen.id === generationId
            ? {
                ...gen,
                jobId: data.job_id,
                status: 'generating',
                message: 'Job submitted successfully',
                dbGenerationId: data.generationId
              }
            : gen
        ))

        // 👇👇👇【新增】获取数据库 ID
        const dbGenerationId = data.generationId

        // Start polling for status updates
        const interval = setInterval(() => {
          // 👇👇👇【修改】传递 dbGenerationId
          pollJobStatus(data.job_id, generationId, dbGenerationId)
        }, 2000) // Poll every 2 seconds

        pollingIntervalsRef.current.set(data.job_id, interval)
      } else {
        throw new Error(data.error || 'Failed to submit generation job')
      }
    } catch (error) {
      console.error('Generation failed:', error)

      // Update generation with error
      setGenerations(prev => prev.map(gen =>
        gen.id === generationId
          ? {
              ...gen,
              status: 'failed',
              error: error instanceof Error ? error.message : 'Unknown error',
              message: 'Generation failed'
            }
          : gen
      ))

      setError(error instanceof Error ? error.message : 'Failed to generate video')
      setIsLoading(false)
    }
  }, [
    config.apiUrl,
    config.apiKey,
    overrideWorkflowSettings,
    pollJobStatus,
    generations
  ])

  // Cancel generation
  const cancelGeneration = useCallback(async (generationId: string, jobId?: string) => {
    if (!jobId) return

    try {
      const response = await fetch(`/api/text-to-video/cancel/${jobId}?apiUrl=${encodeURIComponent(config.apiUrl)}&apiKey=${encodeURIComponent(config.apiKey)}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (response.ok) {
        // Stop polling
        const interval = pollingIntervalsRef.current.get(jobId)
        if (interval) {
          clearInterval(interval)
          pollingIntervalsRef.current.delete(jobId)
        }

        // Update generation status
        setGenerations(prev => prev.map(gen =>
          gen.id === generationId
            ? { ...gen, status: 'failed', message: 'Generation cancelled' }
            : gen
        ))

        setIsLoading(false)
      }
    } catch (error) {
      console.error('Failed to cancel generation:', error)
    }
  }, [config.apiUrl, config.apiKey])

  // Retry generation
  const retryGeneration = useCallback(async (generation: TextToVideoGeneration) => {
    // Set the generation parameters from the failed generation
    setPrompt(generation.prompt)
    setNegativePrompt(generation.negativePrompt || '')
    setWorkflowWithRef(generation.metadata?.workflow || 'default')
    setWidth(generation.metadata?.width || 512)
    setHeight(generation.metadata?.height || 512)
    setSteps(generation.metadata?.steps || 20)
    setCfgScale(generation.metadata?.cfgScale || 7.0)
    setSeed(generation.metadata?.seed || -1)
    setSamplerName(generation.metadata?.samplerName || 'euler')
    setBatchSize(generation.metadata?.batchSize || 1)
    setOutputFormat((generation.metadata?.outputFormat || 'png') as ImageFormat)

    // Remove the failed generation and generate again
    setGenerations(prev => prev.filter(gen => gen.id !== generation.id))

    // Wait a moment for state to update
    setTimeout(() => {
      generateVideo()
    }, 100)
  }, [generateVideo, setWorkflowWithRef])

  // Delete generation
  const deleteGeneration = useCallback(async (generationId: string) => {
    try {
      // Find the generation to get job ID for cleanup
      const generation = generations.find(gen => gen.id === generationId)

      if (generation?.jobId) {
        // Stop polling if active
        const interval = pollingIntervalsRef.current.get(generation.jobId)
        if (interval) {
          clearInterval(interval)
          pollingIntervalsRef.current.delete(generation.jobId)
        }
      }

      // Remove from state
      setGenerations(prev => prev.filter(gen => gen.id !== generationId))

      // Delete from storage
      await textToVideoStorage.deleteGeneration(generationId)
      // 👇👇👇【新增】调用 API 删除云端记录
      await fetch(`/api/text-to-video/generate?id=${generationId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' }
      })
      // 👆👆👆
    } catch (error) {
      console.error('Failed to delete generation:', error)
    }
  }, [generations])

  // Clear error
  const clearError = useCallback(() => {
    setError(null)
  }, [])

  // 创建包装的 setter 函数，确保在更新状态的同时立即更新 refs
  const setWidthWithRef = useCallback((value: number | undefined) => {
    const actualValue = (value === undefined || value === null) 
      ? (DEFAULT_GENERATION_PARAMS.width ?? 512)
      : value
    widthRef.current = actualValue
    setWidth(value)
  }, [])

  const setHeightWithRef = useCallback((value: number | undefined) => {
    const actualValue = (value === undefined || value === null)
      ? (DEFAULT_GENERATION_PARAMS.height ?? 512)
      : value
    heightRef.current = actualValue
    setHeight(value)
  }, [])

  return {
    // Config
    config,
    generations,
    isLoading,
    isInitializing,
    error,

    // Basic parameters
    prompt,
    setPrompt,
    negativePrompt,
    setNegativePrompt,

    // Advanced parameters
    workflow,
    setWorkflow: setWorkflowWithRef,
    width,
    setWidth: setWidthWithRef,
    height,
    setHeight: setHeightWithRef,
    steps,
    setSteps,
    cfgScale,
    setCfgScale,
    seed,
    setSeed,
    samplerName,
    setSamplerName,
    batchSize,
    setBatchSize,
    outputFormat,
    setOutputFormat,
    overrideWorkflowSettings,
    setOverrideWorkflowSettings: setOverrideWorkflowSettingsWithRef,

    // Workflows
    availableWorkflows,
    isLoadingWorkflows,
    loadWorkflows,

    // Actions
    saveConfig,
    generateVideo,
    cancelGeneration,
    retryGeneration,
    deleteGeneration,
    clearError
  }
}

export type UseTextToVideoReturn = ReturnType<typeof useTextToVideo>
