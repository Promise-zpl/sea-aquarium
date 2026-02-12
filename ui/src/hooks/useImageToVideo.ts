import { useState, useEffect, useCallback, useRef } from 'react'
import { imageToVideoStorage } from '@/lib/storage/image-to-video-storage'
import {
  DEFAULT_GENERATION_PARAMS,
  type ImageFormat
} from '@/types/text-to-image'
import type {
  ImageToVideoConfig,
  ImageToVideoGeneration,
  ImageToVideoStatus,
  ImageUploadData
} from '@/types/image-to-video'

export function useImageToVideo() {
  const [config, setConfig] = useState<ImageToVideoConfig>({
    apiUrl: '',
    apiKey: ''
  })
  const [generations, setGenerations] = useState<ImageToVideoGeneration[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isInitializing, setIsInitializing] = useState(true)
  const [isHistoryReady, setIsHistoryReady] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [prompt, setPrompt] = useState('')
  const [negativePrompt, setNegativePrompt] = useState('')
  
  // 两张图片的上传状态
  const [startFrame, setStartFrame] = useState<ImageUploadData | null>(null)
  const [endFrame, setEndFrame] = useState<ImageUploadData | null>(null)
  const [isLoadingStartFrame, setIsLoadingStartFrame] = useState(false)
  const [isLoadingEndFrame, setIsLoadingEndFrame] = useState(false)

  // Advanced generation parameters
  const [workflow, setWorkflow] = useState<string | null>(null)
  const workflowRef = useRef<string | null>(null)
  const overrideWorkflowSettingsRef = useRef(false)
  const [width, setWidth] = useState<number | null>(null)
  const [height, setHeight] = useState<number | null>(null)
  const [steps, setSteps] = useState<number | null>(null)
  const [cfgScale, setCfgScale] = useState<number | null>(null)
  const [seed, setSeed] = useState<number | null>(null)
  const [samplerName, setSamplerName] = useState<string | null>(null)
  const [batchSize, setBatchSize] = useState<number | null>(null)
  const [outputFormat, setOutputFormat] = useState<ImageFormat | null>(null)
  const [overrideWorkflowSettings, setOverrideWorkflowSettingsState] = useState(false)
  const [availableWorkflows, setAvailableWorkflows] = useState<string[]>([])
  const [isLoadingWorkflows, setIsLoadingWorkflows] = useState(false)

  // Ref for tracking polling intervals
  const pollingIntervalsRef = useRef<Map<string, NodeJS.Timeout>>(new Map())

  // Cleanup polling intervals on unmount
  useEffect(() => {
    return () => {
      pollingIntervalsRef.current.forEach(interval => clearInterval(interval))
      pollingIntervalsRef.current.clear()
    }
  }, [])

  // Update workflow ref when workflow state changes
  useEffect(() => {
    workflowRef.current = workflow
  }, [workflow])

  useEffect(() => {
    overrideWorkflowSettingsRef.current = overrideWorkflowSettings
  }, [overrideWorkflowSettings])

  // 创建包装的 setWorkflow 函数
  const setWorkflowWithRef = useCallback((value: string | null) => {
    workflowRef.current = value
    setWorkflow(value)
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
        const savedConfig = await imageToVideoStorage.getConfig()
        setConfig(savedConfig)

        // 👇👇👇【修改：从 API 加载，实现账号隔离】👇👇👇
        try {
          const response = await fetch('/api/image-to-video/generate', {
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
                  resultVideo: item.resultVideo || '',
                  thumbnailUrl: item.thumbnailUrl || undefined,
                  status: item.status,
                  timestamp: item.timestamp,
                  // 映射原图
                  startFrame: item.startFrame, 
                  endFrame: item.endFrame,
                  message: item.message,
                  // 补全默认字段
                  negativePrompt: '', 
                }))
               console.log('[useImageToVideo] 已从数据库同步历史记录:', dbGenerations.length)
               setGenerations(dbGenerations)
             }
          }
        } catch (apiError) {
           console.error('[useImageToVideo] 加载云端记录失败:', apiError)
        }
        // 👆👆👆【修改结束】👆👆👆

        // Auto-load workflows if API is configured
        if (savedConfig.apiUrl && savedConfig.apiKey) {
          setIsLoadingWorkflows(true)
          try {
            const response = await fetch(`/api/workflows?apiUrl=${encodeURIComponent(savedConfig.apiUrl)}&apiKey=${encodeURIComponent(savedConfig.apiKey)}`, {
              method: 'GET',
              headers: {
                'Content-Type': 'application/json',
              },
            })

            if (response.ok) {
              const result = await response.json()
              if (result.success && result.workflows) {
                // 过滤并规范化工作流名称，只显示 img2video_ 开头的
                const workflows = Array.isArray(result.workflows)
                  ? result.workflows.filter((w: unknown) => typeof w === 'string' && w.trim().length > 0 && w.startsWith('img2video_'))
                  : []
                
                setAvailableWorkflows(workflows)

                const currentWorkflow = workflowRef.current
                if (workflows.length > 0 && currentWorkflow && !workflows.includes(currentWorkflow)) {
                  setWorkflowWithRef(workflows[0])
                } else if (workflows.length > 0 && !currentWorkflow) {
                  setWorkflowWithRef(workflows[0])
                }
              } else {
                const defaultWorkflows = ['default', 'realistic', 'anime', 'artistic', 'fantasy']
                setAvailableWorkflows(defaultWorkflows)
                const currentWorkflow = workflowRef.current
                if (!currentWorkflow) {
                  setWorkflowWithRef(defaultWorkflows[0])
                }
              }
            } else {
              const defaultWorkflows = ['default', 'realistic', 'anime', 'artistic', 'fantasy']
              setAvailableWorkflows(defaultWorkflows)
              const currentWorkflow = workflowRef.current
              if (!currentWorkflow) {
                setWorkflowWithRef(defaultWorkflows[0])
              }
            }
          } catch (error) {
            console.error('Failed to auto-load workflows:', error)
            const defaultWorkflows = ['default', 'realistic', 'anime', 'artistic', 'fantasy']
            setAvailableWorkflows(defaultWorkflows)
            const currentWorkflow = workflowRef.current
            if (!currentWorkflow) {
              setWorkflowWithRef(defaultWorkflows[0])
            }
          } finally {
            setIsLoadingWorkflows(false)
          }
        } else {
          const defaultWorkflows = ['default', 'realistic', 'anime', 'artistic', 'fantasy']
          setAvailableWorkflows(defaultWorkflows)
          const currentWorkflow = workflowRef.current
          if (!currentWorkflow) {
            setWorkflowWithRef(defaultWorkflows[0])
          }
        }
      } catch (error) {
        console.error('Failed to load image-to-video data:', error)
        setError('Failed to load saved data')
      } finally {
        setIsInitializing(false)
        setIsHistoryReady(true)
      }
    }

    loadData()
  }, [])

  // Load available workflows
  const loadWorkflows = useCallback(async (overrideConfig?: ImageToVideoConfig) => {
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
        // 过滤并规范化工作流名称，只显示 img2video_ 开头的
        const workflows = Array.isArray(data.workflows)
          ? data.workflows.filter((w: unknown) => typeof w === 'string' && w.trim().length > 0 && w.startsWith('img2video_'))
          : []

        setAvailableWorkflows(workflows)

        const currentWorkflow = workflowRef.current
        if (workflows.length > 0 && currentWorkflow && !workflows.includes(currentWorkflow)) {
          setWorkflowWithRef(workflows[0])
        } else if (workflows.length > 0 && !currentWorkflow) {
          setWorkflowWithRef(workflows[0])
        }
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
  }, [config.apiUrl, config.apiKey, setWorkflowWithRef])

  // Save config
  const saveConfig = useCallback(async (newConfig: ImageToVideoConfig) => {
    try {
      await imageToVideoStorage.saveConfig(newConfig)
      setConfig(newConfig)
      setError(null)

      if (newConfig.apiUrl && newConfig.apiKey) {
        loadWorkflows(newConfig)
      }
    } catch (error) {
      console.error('Failed to save config:', error)
      setError('Failed to save API configuration')
    }
  }, [loadWorkflows])

  // Convert file to base64
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.readAsDataURL(file)
      reader.onload = () => {
        const result = reader.result as string
        const base64 = result.includes(',') ? result.split(',')[1] : result
        resolve(base64)
      }
      reader.onerror = error => reject(error)
    })
  }

  // Handle image upload for start frame
  const handleStartFrameUpload = useCallback(async (file: File) => {
    if (!file) {
      return
    }

    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file')
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('Image size must be less than 10MB')
      return
    }

    if (!config.apiUrl || !config.apiKey) {
      setError('Please configure API URL and API Key first')
      return
    }

    setIsLoadingStartFrame(true)
    setError(null)

    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch('/api/image-to-video/upload', {
        method: 'POST',
        headers: {
          'x-api-url': config.apiUrl,
          'x-api-key': config.apiKey,
        },
        body: formData,
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || errorData.detail || `Upload failed with status ${response.status}`)
      }

      const result = await response.json()

      if (!result.success || !result.path) {
        throw new Error(result.error || 'Upload failed: No path returned')
      }

      const preview = URL.createObjectURL(file)
      const base64 = await fileToBase64(file)

      const uploadData: ImageUploadData = {
        file,
        preview,
        base64,
        filename: result.filename,
        path: result.path
      }

      setStartFrame(uploadData)
    } catch (error) {
      console.error('Failed to upload start frame:', error)
      const errorMessage = error instanceof Error ? error.message : 'Failed to upload image'
      setError(errorMessage)
    } finally {
      setIsLoadingStartFrame(false)
    }
  }, [config])

  // Handle image upload for end frame
  const handleEndFrameUpload = useCallback(async (file: File) => {
    if (!file) {
      return
    }

    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file')
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('Image size must be less than 10MB')
      return
    }

    if (!config.apiUrl || !config.apiKey) {
      setError('Please configure API URL and API Key first')
      return
    }

    setIsLoadingEndFrame(true)
    setError(null)

    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch('/api/image-to-video/upload', {
        method: 'POST',
        headers: {
          'x-api-url': config.apiUrl,
          'x-api-key': config.apiKey,
        },
        body: formData,
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || errorData.detail || `Upload failed with status ${response.status}`)
      }

      const result = await response.json()

      if (!result.success || !result.path) {
        throw new Error(result.error || 'Upload failed: No path returned')
      }

      const preview = URL.createObjectURL(file)
      const base64 = await fileToBase64(file)

      const uploadData: ImageUploadData = {
        file,
        preview,
        base64,
        filename: result.filename,
        path: result.path
      }

      setEndFrame(uploadData)
    } catch (error) {
      console.error('Failed to upload end frame:', error)
      const errorMessage = error instanceof Error ? error.message : 'Failed to upload image'
      setError(errorMessage)
    } finally {
      setIsLoadingEndFrame(false)
    }
  }, [config])

  // Clear uploaded images
  const clearStartFrame = useCallback(() => {
    if (startFrame?.preview) {
      URL.revokeObjectURL(startFrame.preview)
    }
    setStartFrame(null)
  }, [startFrame])

  const clearEndFrame = useCallback(() => {
    if (endFrame?.preview) {
      URL.revokeObjectURL(endFrame.preview)
    }
    setEndFrame(null)
  }, [endFrame])

  // Load workflows when config is updated
  useEffect(() => {
    if (config.apiUrl && config.apiKey) {
      loadWorkflows()
    } else {
      setAvailableWorkflows([])
    }
  }, [config.apiUrl, config.apiKey, loadWorkflows])

  // Ensure workflow is always valid when availableWorkflows changes
  useEffect(() => {
    if (availableWorkflows.length > 0) {
      const currentWorkflow = workflowRef.current
      if (!currentWorkflow || !availableWorkflows.includes(currentWorkflow)) {
        setWorkflowWithRef(availableWorkflows[0])
      }
    }
  }, [availableWorkflows, setWorkflowWithRef])

  // Poll job status
  // 👇 增加 dbGenerationId 参数
  const pollJobStatus = useCallback(async (jobId: string, generationId: string, dbGenerationId?: string) => {
    try {
      // 👇 URL 增加 &generationId=${dbGenerationId || ''}
      const response = await fetch(`/api/image-to-video/status/${jobId}?apiUrl=${encodeURIComponent(config.apiUrl)}&apiKey=${encodeURIComponent(config.apiKey)}&generationId=${dbGenerationId || ''}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error(`Status check failed: ${response.status}`)
      }

      const data = await response.json()

      // Process video URL
      let processedVideo = data.video || ''
      if (!processedVideo && data.files && data.files.length > 0) {
        processedVideo = data.files[0]
      }
      
      if (processedVideo && processedVideo.startsWith('/')) {
        const baseUrl = config.apiUrl.replace(/\/$/, '')
        processedVideo = `${baseUrl}${processedVideo}`
      }

      const currentGeneration = generations.find(gen => gen.id === generationId)

      // Check if job is completed - including error status
      const isCompleted = data.completed === true || 
        data.status === 'completed' || 
        data.status === 'success' || 
        data.status === 'failed' || 
        data.status === 'error' || 
        data.status === 'cancelled' ||
        (data.hasError === true)

      // Determine final status and error message
      let finalStatus = data.status
      let finalError = data.error || (data as any).errorMessage

      // Map error status to failed
      if (data.status === 'error' || data.hasError === true) {
        finalStatus = 'failed'
        finalError = finalError || data.errorMessage || 'Generation failed with an error'
      }

      if (data.completed === true && data.status === 'completed') {
        finalStatus = 'success'
      }

      if ((data.completed === true || data.status === 'success' || data.status === 'completed') && !processedVideo) {
        finalStatus = 'failed'
        finalError = 'Video generation completed successfully, but no video was returned. Please try again.'
      }

      // Update state with final status
      setGenerations(prev => prev.map(gen =>
        gen.id === generationId
          ? {
              ...gen,
              status: finalStatus as ImageToVideoStatus,
              jobId: data.job_id || gen.jobId,
              progress: data.progress,
              currentStep: data.current_step,
              totalSteps: data.total_steps,
              message: data.message,
              resultVideo: processedVideo,
              error: finalError,
              elapsedTime: data.elapsed_time,
              estimatedTime: data.estimated_time
            }
          : gen
      ))
      
      if (isCompleted) {
        const interval = pollingIntervalsRef.current.get(jobId)
        if (interval) {
          clearInterval(interval)
          pollingIntervalsRef.current.delete(jobId)
        }

        if (currentGeneration) {
          await imageToVideoStorage.saveGeneration({
            ...currentGeneration,
            status: finalStatus as ImageToVideoStatus,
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

      setGenerations(prev => prev.map(gen =>
        gen.id === generationId
          ? { ...gen, status: 'failed', error: error instanceof Error ? error.message : 'Unknown error' }
          : gen
      ))

      const interval = pollingIntervalsRef.current.get(jobId)
      if (interval) {
        clearInterval(interval)
        pollingIntervalsRef.current.delete(jobId)
      }

      setIsLoading(false)
    }
  }, [generations, config.apiUrl, config.apiKey])

  // Generate video
  const generateVideo = useCallback(async () => {
    if (!config.apiUrl || !config.apiKey) {
      setError('Please configure API URL and API Key first')
      return
    }

    if (!startFrame || !startFrame.filename) {
      setError('Please upload start frame image first')
      return
    }

    if (!endFrame || !endFrame.filename) {
      setError('Please upload end frame image first')
      return
    }

    if (!prompt || !prompt.trim()) {
      // Error message will be handled by the UI component
      setError('Please enter a prompt')
      return
    }

    // Get current workflow value
    let currentWorkflowValue = ''
    if (typeof document !== 'undefined') {
      const workflowSelect = document.getElementById('workflow') as HTMLSelectElement
      if (workflowSelect && workflowSelect.value) {
        const domWorkflow = workflowSelect.value.trim()
        if (domWorkflow) {
          currentWorkflowValue = domWorkflow
          if (workflowRef.current !== domWorkflow) {
            workflowRef.current = domWorkflow
          }
        }
      }
    }
    
    if (!currentWorkflowValue) {
      currentWorkflowValue = (workflowRef.current && workflowRef.current.trim()) || ''
    }
    
    if (!currentWorkflowValue && workflow && workflow.trim()) {
      currentWorkflowValue = workflow.trim()
      workflowRef.current = workflow
    }

    // Use default workflow if none selected
    if (!currentWorkflowValue) {
      currentWorkflowValue = 'text2video_basic'
    }

    setIsLoading(true)
    setError(null)

    const generationId = `img2vid_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    const newGeneration: ImageToVideoGeneration = {
      id: generationId,
      prompt: prompt.trim(),
      negativePrompt: negativePrompt.trim() || undefined,
      startFrame: startFrame.base64,
      endFrame: endFrame.base64,
      resultVideo: '',
      timestamp: Date.now(),
      status: 'pending'
    }

    setGenerations(prev => [newGeneration, ...prev])

    try {
      // Request payload: only workflow, prompt, startImage, endImage (plus optional negativePrompt)
      const requestData: any = {
        startImage: startFrame.filename,
        endImage: endFrame.filename,
        workflow: currentWorkflowValue,
        prompt: prompt.trim()
      }

      // 不再向后端传递负面提示词，按需求仅传递必要参数

      const response = await fetch('/api/image-to-video/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-url': config.apiUrl,
          'x-api-key': config.apiKey
        },
        body: JSON.stringify(requestData),
      })

      const result = await response.json()

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Failed to generate video')
      }

      if (!result.job_id) {
        throw new Error('No job ID received')
      }

      // 👇👇👇【新增】获取数据库 ID
      const dbGenerationId = result.generationId

      setGenerations(prev => prev.map(gen =>
        gen.id === generationId
          ? {
              ...gen,
              jobId: result.job_id,
              status: 'generating',
              message: 'Job submitted successfully',
              dbGenerationId: result.generationId
            }
          : gen
      ))

      const interval = setInterval(() => {
        // 👇👇👇【修改】传递 dbGenerationId
        pollJobStatus(result.job_id, generationId, dbGenerationId)
      }, 2000)

      pollingIntervalsRef.current.set(result.job_id, interval)

    } catch (error) {
      console.error('Failed to generate video:', error)
      const errorMessage = error instanceof Error ? error.message : 'Failed to generate video'

      setGenerations(prev => prev.map(gen =>
        gen.id === generationId
          ? {
              ...gen,
              status: 'failed',
              error: errorMessage,
              message: 'Generation failed'
            }
          : gen
      ))

      setError(errorMessage)
      setIsLoading(false)
    }
  }, [
    config,
    startFrame,
    endFrame,
    prompt,
    negativePrompt,
    workflow,
    pollJobStatus
  ])

  // Cancel generation
  const cancelGeneration = useCallback(async (generationId: string, jobId?: string) => {
    if (!jobId) return

    try {
      const response = await fetch(`/api/image-to-video/cancel/${jobId}?apiUrl=${encodeURIComponent(config.apiUrl)}&apiKey=${encodeURIComponent(config.apiKey)}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (response.ok) {
        const interval = pollingIntervalsRef.current.get(jobId)
        if (interval) {
          clearInterval(interval)
          pollingIntervalsRef.current.delete(jobId)
        }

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

  // Delete generation
  const deleteGeneration = useCallback(async (generationId: string) => {
    try {
      const generation = generations.find(gen => gen.id === generationId)

      if (generation?.jobId) {
        const interval = pollingIntervalsRef.current.get(generation.jobId)
        if (interval) {
          clearInterval(interval)
          pollingIntervalsRef.current.delete(generation.jobId)
        }
      }

      setGenerations(prev => prev.filter(gen => gen.id !== generationId))
      await imageToVideoStorage.deleteGeneration(generationId)
      // 👇👇👇【新增】调用 API 删除云端记录
      await fetch(`/api/image-to-video/generate?id=${generationId}`, {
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

  return {
    // State
    config,
    generations,
    isLoading,
    isInitializing,
    isHistoryReady,
    error,
    prompt,
    negativePrompt,
    startFrame,
    endFrame,
    isLoadingStartFrame,
    isLoadingEndFrame,
    workflow,
    width,
    height,
    steps,
    cfgScale,
    seed,
    samplerName,
    batchSize,
    outputFormat,
    availableWorkflows,
    isLoadingWorkflows,
    overrideWorkflowSettings,

    // Actions
    setPrompt,
    setNegativePrompt,
    saveConfig,
    handleStartFrameUpload,
    handleEndFrameUpload,
    clearStartFrame,
    clearEndFrame,
    generateVideo,
    cancelGeneration,
    deleteGeneration,
    clearError,
    setWorkflow: setWorkflowWithRef,
    setWidth,
    setHeight,
    setSteps,
    setCfgScale,
    setSeed,
    setSamplerName,
    setBatchSize,
    setOutputFormat,
    setOverrideWorkflowSettings: setOverrideWorkflowSettingsWithRef,
    loadWorkflows
  }
}

export type UseImageToVideoReturn = ReturnType<typeof useImageToVideo>
