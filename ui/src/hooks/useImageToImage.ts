import { useState, useEffect, useCallback, useRef } from 'react'
import { imageToImageStorage } from '@/lib/storage/image-to-image-storage'
import {
  DEFAULT_GENERATION_PARAMS,
  type ImageFormat
} from '@/types/text-to-image'
import type {
  ImageToImageConfig,
  ImageToImageGeneration,
  ImageToImageGenerationParams,
  ImageToImageStatus,
  ImageUploadData
} from '@/types/image-to-image'

export function useImageToImage() {
  const [config, setConfig] = useState<ImageToImageConfig>({
    apiUrl: '',
    apiKey: ''
  })
  const [generations, setGenerations] = useState<ImageToImageGeneration[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isInitializing, setIsInitializing] = useState(true)
  const [isHistoryReady, setIsHistoryReady] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [prompt, setPrompt] = useState('')
  const [negativePrompt, setNegativePrompt] = useState('')
  const [uploadedImage, setUploadedImage] = useState<ImageUploadData | null>(null)

  // Advanced generation parameters
  const [workflow, setWorkflow] = useState<string | null>(null)
  // Ref for workflow to avoid closure issues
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

  // 创建包装的 setWorkflow 函数，确保在更新状态的同时立即更新 ref
  const setWorkflowWithRef = useCallback((value: string | null) => {
    // 先更新 ref，确保立即生效
    workflowRef.current = value
    // 再更新状态（用于 UI 显示）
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
        // 1. 加载配置
        const savedConfig = await imageToImageStorage.getConfig()
        setConfig(savedConfig)

        // 👇👇👇【核心修改：严格隔离模式】👇👇👇
        // 逻辑：如果能连接云端，就只显示云端数据。绝不混合本地缓存。
        let loadedFromCloud = false

        try {
          // 尝试从云端（数据库）拉取当前账号的数据
          const response = await fetch('/api/image-to-image/generate', {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' }
          })
          
          if (response.ok) {
            const result = await response.json()
            if (result.success && Array.isArray(result.data)) {
              // 转换云端数据格式
              const dbGenerations = result.data.map((item: any) => ({
                id: item.id,
                jobId: item.jobId,
                prompt: item.prompt,
                resultImage: item.url || '', 
                sourceImage: item.inputImage || '',
                timestamp: new Date(item.createdAt).getTime(),
                status: item.status,
                workflow: item.workflow,
                width: item.width || 1024,
                height: item.height || 1024,
                images: item.images || []
              }))

              console.log(`[useImageToImage] 账号同步成功: 加载 ${dbGenerations.length} 条数据`)
              
              // ✅ 关键点：直接覆盖，完全忽略本地缓存
              // 这样账号 B 就绝对不会看到 账号 A 留在本地的图了
              setGenerations(dbGenerations)
              loadedFromCloud = true
            }
          }
        } catch (apiError) {
          console.warn('[useImageToImage] 云端连接失败:', apiError)
        }

        // 只有在“完全没登录”或者“云端挂了”的情况下，才显示本地缓存作为保底
        // 只要登录了（loadedFromCloud === true），本地缓存就会被隐藏
        if (!loadedFromCloud) {
             console.log('[useImageToImage] 未连接账号，显示本地临时记录')
             const recentGenerations = await imageToImageStorage.getRecentGenerations(10)
             setGenerations(recentGenerations)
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
                // 过滤并规范化工作流名称
                const workflows = Array.isArray(result.workflows)
                  ? result.workflows.filter((w: unknown) => typeof w === 'string' && w.trim().length > 0)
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
              } else {
                // Set default workflows if API doesn't support workflow listing
                const defaultWorkflows = ['default', 'realistic', 'anime', 'artistic', 'fantasy']
                setAvailableWorkflows(defaultWorkflows)
                const currentWorkflow = workflowRef.current
                if (!currentWorkflow) {
                  setWorkflowWithRef(defaultWorkflows[0])
                }
              }
            } else {
              // Set default workflows on HTTP error
              const defaultWorkflows = ['default', 'realistic', 'anime', 'artistic', 'fantasy']
              setAvailableWorkflows(defaultWorkflows)
              const currentWorkflow = workflowRef.current
              if (!currentWorkflow) {
                setWorkflowWithRef(defaultWorkflows[0])
              }
            }
          } catch (error) {
            console.error('Failed to auto-load workflows:', error)
            // Set default workflows on error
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
          // Set default workflows if no API configured
          const defaultWorkflows = ['default', 'realistic', 'anime', 'artistic', 'fantasy']
          setAvailableWorkflows(defaultWorkflows)
          const currentWorkflow = workflowRef.current
          if (!currentWorkflow) {
            setWorkflowWithRef(defaultWorkflows[0])
          }
        }
      } catch (error) {
        console.error('Failed to load image-to-image data:', error)
        setError('Failed to load saved data')
      } finally {
        setIsInitializing(false)
        setIsHistoryReady(true)
      }
    }

    loadData()
  }, [])

  // Load available workflows
  const loadWorkflows = useCallback(async (overrideConfig?: ImageToImageConfig) => {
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
        // 过滤并规范化工作流名称，只显示 img2img_ 开头的
        const workflows = Array.isArray(data.workflows)
          ? data.workflows.filter((w: unknown) => typeof w === 'string' && w.trim().length > 0 && w.startsWith('img2img_'))
          : []

        setAvailableWorkflows(workflows)

        // 使用 ref 获取最新的工作流值，避免闭包问题
        const currentWorkflow = workflowRef.current
        // 如果当前工作流不在列表中，则选择第一个工作流
        // 只有在当前工作流确实不在列表中时才重置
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
        // 如果API返回失败，仍然保持当前工作流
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
  const saveConfig = useCallback(async (newConfig: ImageToImageConfig) => {
    try {
      await imageToImageStorage.saveConfig(newConfig)
      setConfig(newConfig)
      setError(null)

      // 当API配置更新时，自动加载工作流
      // 直接传入 newConfig，避免闭包问题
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
        // Remove data:image/...;base64, prefix if needed
        const base64 = result.includes(',') ? result.split(',')[1] : result
        resolve(base64)
      }
      reader.onerror = error => reject(error)
    })
  }

  // Handle image upload using /api/image-to-image/upload endpoint
  const handleImageUpload = useCallback(async (file: File) => {
    console.log('🚀 handleImageUpload called with file:', file?.name, 'Size:', file?.size)

    if (!file) {
      console.log('❌ No file provided')
      return
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      console.log('❌ Invalid file type:', file.type)
      setError('Please upload an image file')
      return
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      console.log('❌ File too large:', file.size)
      setError('Image size must be less than 10MB')
      return
    }

    // Check if API is configured
    if (!config.apiUrl || !config.apiKey) {
      console.log('❌ API not configured:', { apiUrl: config.apiUrl, hasApiKey: !!config.apiKey })
      setError('Please configure API URL and API Key first')
      return
    }

    console.log('✅ All validations passed, starting upload...')
    setIsLoading(true)
    setError(null)

    try {
      // Create FormData for multipart/form-data request
      const formData = new FormData()
      formData.append('file', file)

      console.log('📤 Sending request to /api/image-to-image/upload')
      // Call our Next.js image-to-image upload endpoint
      const response = await fetch('/api/image-to-image/upload', {
        method: 'POST',
        headers: {
          'x-api-url': config.apiUrl,
          'x-api-key': config.apiKey,
        },
        body: formData, // No Content-Type header needed, browser sets it automatically for FormData
      })

      console.log('📥 Upload response status:', response.status)
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        console.log('❌ Upload failed:', errorData)
        throw new Error(errorData.error || errorData.detail || `Upload failed with status ${response.status}`)
      }

      const result = await response.json()
      console.log('✅ Upload response data:', result)

      if (!result.success || !result.path) {
        throw new Error(result.error || 'Upload failed: No path returned')
      }

      // Create preview and base64 data for client-side use
      const preview = URL.createObjectURL(file)
      console.log('🖼️ Created preview URL:', preview.substring(0, 50) + '...')

      const base64 = await fileToBase64(file)
      console.log('🔢 Converted to base64, length:', base64.length)

      const uploadData: ImageUploadData = {
        file,
        preview,
        base64,
        filename: result.filename, // 保存上传后的文件名
        path: result.path, // 保存上传后的文件路径，用于生成请求
        minioUrl: result.minioUrl
      }

      console.log('💾 Calling setUploadedImage with data:', {
        hasFile: !!uploadData.file,
        hasPreview: !!uploadData.preview,
        hasFilename: !!uploadData.filename,
        filename: uploadData.filename,
        hasPath: !!uploadData.path,
        path: uploadData.path,
        base64Length: uploadData.base64.length
      })

      setUploadedImage(uploadData)

      // 等待状态更新
      setTimeout(() => {
        console.log('🔍 After setUploadedImage timeout - uploadedImage state check...')
      }, 100)

      console.log('✅ Image uploaded successfully, filename:', result.filename)
    } catch (error) {
      console.error('❌ Failed to upload image:', error)
      const errorMessage = error instanceof Error ? error.message : 'Failed to upload image'
      setError(errorMessage)
    } finally {
      setIsLoading(false)
      console.log('🏁 handleImageUpload finished')
    }
  }, [config])

  // Clear uploaded image
  const clearUploadedImage = useCallback(() => {
    if (uploadedImage?.preview) {
      URL.revokeObjectURL(uploadedImage.preview)
    }
    setUploadedImage(null)
  }, [uploadedImage])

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
  // 只有在工作流列表不为空，且当前工作流为空或不在列表中时，才设置为第一个
  useEffect(() => {
    if (availableWorkflows.length > 0) {
      // 如果当前工作流为空，或者不在可用列表中，才设置为第一个
      const currentWorkflow = workflowRef.current
      if (!currentWorkflow || !availableWorkflows.includes(currentWorkflow)) {
        console.log(`[useEffect] 工作流无效或为空 (当前: ${currentWorkflow})，设置为第一个: ${availableWorkflows[0]}`)
        setWorkflowWithRef(availableWorkflows[0])
      } else {
        console.log(`[useEffect] 保持当前工作流: ${currentWorkflow}`)
      }
    }
  }, [availableWorkflows, setWorkflowWithRef])

  // Poll job status - 参考文生图的逻辑
  // 👇 增加第三个参数 dbGenerationId
  const pollJobStatus = useCallback(async (jobId: string, generationId: string, dbGenerationId?: string) => {
    try {
      // 👇 在 URL 末尾加上 &generationId=${dbGenerationId}
      const response = await fetch(`/api/image-to-image/status/${jobId}?apiUrl=${encodeURIComponent(config.apiUrl)}&apiKey=${encodeURIComponent(config.apiKey)}&generationId=${dbGenerationId || ''}`, {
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
        hasImages: !!data.images && data.images.length > 0,
        imageArray: data.images
      })

      // Find the current generation before updating (to preserve all fields)
      const currentGeneration = generations.find(gen => gen.id === generationId)

      // Process image URLs - add API URL prefix if they are relative paths
      console.log(`[pollJobStatus] Processing images from API:`, {
        originalImages: data.images || [],
        imageCount: (data.images || []).length,
        apiUrl: config.apiUrl
      })

      const processedImages = (data.images || []).map((imageUrl: string) => {
        // If the image URL starts with /, it's a relative path, so prepend the API URL
        if (imageUrl.startsWith('/')) {
          // Remove trailing slash from API URL if present, then concatenate
          const baseUrl = config.apiUrl.replace(/\/$/, '')
          const fullUrl = `${baseUrl}${imageUrl}`
          console.log(`[pollJobStatus] Processing image:`, {
            original: imageUrl,
            processed: fullUrl
          })
          return fullUrl
        }
        // If it's already a full URL, return as is
        console.log(`[pollJobStatus] Image already full URL:`, imageUrl)
        return imageUrl
      })

      console.log(`[pollJobStatus] Final processed images:`, processedImages)

      // Use first image as result image
      const resultImage = processedImages.length > 0 ? processedImages[0] : ''

      // Update generation with new status and result image
      setGenerations(prev => prev.map(gen =>
        gen.id === generationId
          ? {
              ...gen,
              status: data.status as any,
              jobId: data.job_id || gen.jobId,
              progress: data.progress,
              message: data.message,
              error: data.error,
              resultImage: resultImage || gen.resultImage // 更新图片 URL
            }
          : gen
      ))

      // If completed, success, failed, or cancelled, stop polling and save to storage
      // 新API返回 completed 字段，如果为 true 则停止轮询
      const isCompleted = data.completed === true || data.status === 'completed' || data.status === 'success' || data.status === 'failed' || data.status === 'cancelled'
      
      if (isCompleted) {
        const interval = pollingIntervalsRef.current.get(jobId)
        if (interval) {
          clearInterval(interval)
          pollingIntervalsRef.current.delete(jobId)
        }

        // Handle success/completed status
        let finalStatus = data.status
        let finalError = data.error

        // 如果 completed 为 true 但 status 不是 success，将 status 映射为 success
        if (data.completed === true && data.status === 'completed') {
          finalStatus = 'success'
        }

        if ((data.completed === true || data.status === 'success' || data.status === 'completed') && (!data.images || data.images.length === 0)) {
          // Success/completed but no images
          finalStatus = 'failed'
          finalError = 'Image generation completed successfully, but no images were returned. Please try adjusting your prompt or parameters and try again.'
        }

        // Save final generation to storage
        if (currentGeneration) {
          await imageToImageStorage.saveGeneration({
            ...currentGeneration,
            status: finalStatus as any,
            resultImage: resultImage || currentGeneration.resultImage,
            jobId: data.job_id,
            progress: data.progress,
            message: data.message,
            error: finalError
          })
        }

        // Update state again with final status (in case status was changed)
        if (finalStatus !== data.status) {
          setGenerations(prev => prev.map(gen =>
            gen.id === generationId
              ? {
                  ...gen,
                  status: finalStatus as any,
                  error: finalError
                }
              : gen
          ))
        }

        setIsLoading(false)
      }
      // If status is 'running' or 'pending', do nothing - let setInterval continue calling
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

  // Generate image
  const generateImage = useCallback(async (
    promptText: string,
    negativePromptText?: string
  ) => {
    if (!config.apiUrl || !config.apiKey) {
      setError('Please configure API URL and API Key first')
      return
    }

    if (!promptText.trim()) {
      setError('Please enter a prompt')
      return
    }

    if (!uploadedImage) {
      setError('Please upload an image first')
      return
    }

    if (!uploadedImage.filename) {
      setError('Image upload incomplete. Please upload the image again.')
      return
    }

    // 优先从 DOM 读取工作流值（最可靠，因为这是用户当前在界面上看到和选择的值）
    let currentWorkflowValue = ''
    if (typeof document !== 'undefined') {
      const workflowSelect = document.getElementById('workflow') as HTMLSelectElement
      if (workflowSelect && workflowSelect.value) {
        const domWorkflow = workflowSelect.value.trim()
        if (domWorkflow) {
          currentWorkflowValue = domWorkflow
          // 同时更新 ref，确保后续使用正确
          if (workflowRef.current !== domWorkflow) {
            console.log(`[generateImage] 🔧 从 DOM 读取工作流值: ${domWorkflow} (ref 值: ${workflowRef.current}, state 值: ${workflow})`)
            workflowRef.current = domWorkflow
          }
        }
      }
    }
    
    // 如果从 DOM 读取失败，尝试使用 ref 值
    if (!currentWorkflowValue) {
      currentWorkflowValue = (workflowRef.current && workflowRef.current.trim()) || ''
      if (currentWorkflowValue) {
        console.log(`[generateImage] 🔧 使用 ref 值作为工作流: ${currentWorkflowValue}`)
      }
    }
    
    // 如果 ref 值也没有，最后尝试使用状态值
    if (!currentWorkflowValue && workflow && workflow.trim()) {
      currentWorkflowValue = workflow.trim()
      console.log(`[generateImage] 🔧 使用状态值作为工作流: ${currentWorkflowValue}`)
      workflowRef.current = workflow
    }

    // 如果还是没有，使用默认值
    if (!currentWorkflowValue) {
      currentWorkflowValue = DEFAULT_GENERATION_PARAMS.workflow || 'default'
      console.log(`[generateImage] 🔧 使用默认工作流: ${currentWorkflowValue}`)
    }

    console.log(`[generateImage] 🔍 工作流值检查:`, {
      workflowState: workflow,
      workflowRef: workflowRef.current,
      finalValue: currentWorkflowValue
    })

    setIsLoading(true)
    setError(null)

    // Create a new generation record with 'pending' status
    const generationId = `img2img_${Date.now()}`
    const newGeneration: ImageToImageGeneration = {
      id: generationId,
      prompt: promptText.trim(),
      negativePrompt: negativePromptText?.trim() || undefined,
      sourceImage: uploadedImage.base64,
      resultImage: '',
      timestamp: Date.now(),
      status: 'pending'
    }

    // Add to generations list immediately
    setGenerations(prev => [newGeneration, ...prev])

    try {
      const requestData: any = {
        apiUrl: config.apiUrl,
        apiKey: config.apiKey,
        prompt: promptText.trim(),
        negativePrompt: negativePromptText?.trim() || undefined,
        inputImage: uploadedImage.filename, // 使用上传后的文件名，而不是路径或 base64
        sourceImageUrl: uploadedImage.minioUrl,
        workflow: currentWorkflowValue
      }

      const shouldOverrideWorkflow = overrideWorkflowSettingsRef.current

      // 如果选择了覆盖工作流的高级设置，则传递所有高级设置参数
      // 否则只传递 workflow，不传递其他高级设置参数
      if (shouldOverrideWorkflow) {
        requestData.width = width || DEFAULT_GENERATION_PARAMS.width
        requestData.height = height || DEFAULT_GENERATION_PARAMS.height
        requestData.steps = steps || DEFAULT_GENERATION_PARAMS.steps
        requestData.cfgScale = cfgScale || DEFAULT_GENERATION_PARAMS.cfgScale
        requestData.seed = seed || DEFAULT_GENERATION_PARAMS.seed
        requestData.samplerName = samplerName || DEFAULT_GENERATION_PARAMS.samplerName
        requestData.batchSize = batchSize || DEFAULT_GENERATION_PARAMS.batchSize
        requestData.outputFormat = outputFormat || DEFAULT_GENERATION_PARAMS.outputFormat

        // 只有在覆盖工作流高级设置时才验证宽高，避免未启用情况下的 undefined 报错
        if (typeof requestData.width !== 'number' || requestData.width < 64 || requestData.width > 2048) {
          console.log(`[generateImage] ❌ 无效的 width 值:`, requestData.width)
          throw new Error(`Invalid width: ${requestData.width}. Must be between 64 and 2048.`)
        }
        if (typeof requestData.height !== 'number' || requestData.height < 64 || requestData.height > 2048) {
          console.log(`[generateImage] ❌ 无效的 height 值:`, requestData.height)
          throw new Error(`Invalid height: ${requestData.height}. Must be between 64 and 2048.`)
        }
      }

      const response = await fetch('/api/image-to-image/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      })

      const result = await response.json()

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Failed to generate image')
      }
      

      if (!result.job_id) {
        throw new Error('No job ID received')
      }

      // Update the generation with job_id and pending status
      const updatedGeneration: ImageToImageGeneration = {
        ...newGeneration,
        jobId: result.job_id,
        status: 'pending'
      }

      // Update local state
      setGenerations(prev =>
        prev.map(gen => gen.id === generationId ? updatedGeneration : gen)
      )

      // 👇👇👇【新增】拿到后端返回的数据库 ID 👇👇👇
      const dbGenerationId = result.generationId

      // Start polling for status updates
      const interval = setInterval(() => {
        pollJobStatus(result.job_id, generationId, dbGenerationId)
      }, 2000) // Poll every 2 seconds

      pollingIntervalsRef.current.set(result.job_id, interval)

      return

    } catch (error) {
      console.error('Failed to generate image:', error)
      const errorMessage = error instanceof Error ? error.message : 'Failed to generate image'

      // Update the generation with error
      const failedGeneration: ImageToImageGeneration = {
        ...newGeneration,
        status: 'failed',
        error: errorMessage
      }

      setGenerations(prev =>
        prev.map(gen => gen.id === generationId ? failedGeneration : gen)
      )

      setError(errorMessage)
      throw error
    } finally {
      setIsLoading(false)
    }
  }, [config, uploadedImage, workflow, overrideWorkflowSettings, pollJobStatus])

  // Retry generation
  const retryGeneration = useCallback(async (generation: ImageToImageGeneration) => {
    // Set the uploaded image and regenerate
    setUploadedImage({
      file: new File([], 'source.jpg'),
      preview: `data:image/jpeg;base64,${generation.sourceImage}`,
      base64: generation.sourceImage
    })

    setPrompt(generation.prompt)
    setNegativePrompt(generation.negativePrompt || '')

    await generateImage(generation.prompt, generation.negativePrompt)
  }, [generateImage])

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
      await imageToImageStorage.deleteGeneration(generationId)
      
      // 👇👇👇【新增】发送请求给后端，彻底删除数据库记录和文件 👇👇👇
      await fetch(`/api/image-to-image/generate?id=${generationId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        }
      })
      console.log(`[deleteGeneration] 远程删除请求已发送: ${generationId}`)
      // 👆👆👆【新增结束】👆👆👆

      setError(null)
    } catch (error) {
      console.error('Failed to delete generation:', error)
      setError('Failed to delete generation')
    }
  }, [generations])

  // Clear all generations
  const clearAllGenerations = useCallback(async () => {
    try {
      await imageToImageStorage.clearAllGenerations()
      setGenerations([])
      setError(null)
    } catch (error) {
      console.error('Failed to clear generations:', error)
      setError('Failed to clear generations')
    }
  }, [])

  // Search generations
  const searchGenerations = useCallback(async (query: string) => {
    try {
      const results = await imageToImageStorage.searchGenerations(query)
      setGenerations(results)
      setError(null)
    } catch (error) {
      console.error('Failed to search generations:', error)
      setError('Failed to search generations')
    }
  }, [])

  // Refresh generations
  const refreshGenerations = useCallback(async () => {
    try {
      const recentGenerations = await imageToImageStorage.getRecentGenerations(10)
      setGenerations(recentGenerations)
      setError(null)
    } catch (error) {
      console.error('Failed to refresh generations:', error)
      setError('Failed to refresh generations')
    }
  }, [])

  // Clear error
  const clearError = useCallback(() => {
    setError(null)
  }, [])

  // Get generation statistics
  const getStats = useCallback(async () => {
    try {
      const count = await imageToImageStorage.getGenerationCount()
      return { total: count }
    } catch (error) {
      console.error('Failed to get stats:', error)
      return { total: 0 }
    }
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
    uploadedImage,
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

    // Actions
    setPrompt,
    setNegativePrompt,
    saveConfig,
    handleImageUpload,
    clearUploadedImage,
    generateImage,
    retryGeneration,
    deleteGeneration,
    clearAllGenerations,
    searchGenerations,
    refreshGenerations,
    clearError,
    getStats,
    setWorkflow: setWorkflowWithRef,
    setWidth,
    setHeight,
    setSteps,
    setCfgScale,
    setSeed,
    setSamplerName,
    setBatchSize,
    setOutputFormat,
    overrideWorkflowSettings,
    setOverrideWorkflowSettings: setOverrideWorkflowSettingsWithRef,
    loadWorkflows
  }
}
