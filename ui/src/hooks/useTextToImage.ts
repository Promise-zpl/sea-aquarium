import { useState, useEffect, useCallback, useRef } from 'react'
import { textToImageStorage } from '@/lib/storage/text-to-image-storage'
import type {
  TextToImageConfig,
  TextToImageGeneration,
  TextToImageGenerationParams,
  TextToImageStatus,
  ImageFormat
} from '@/types/text-to-image'
import {
  DEFAULT_GENERATION_PARAMS
} from '@/types/text-to-image'

export function useTextToImage() {
  // 添加 hook 实例 ID，用于追踪 hook 是否被重新创建
  const hookInstanceId = useRef(`hook_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`)
  console.log(`[useTextToImage] Hook 实例创建/更新，ID: ${hookInstanceId.current}`)
  
  const [config, setConfig] = useState<TextToImageConfig>({
    apiUrl: '',
    apiKey: ''
  })
  const [generations, setGenerations] = useState<TextToImageGeneration[]>([])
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
  
  // Ref for tracking if workflows are being loaded from saveConfig
  // 用于防止 useEffect 重复调用 loadWorkflows
  const isLoadingWorkflowsFromSaveRef = useRef(false)

  // Refs for always-up-to-date state values
  // 使用 refs 来避免闭包陷阱，确保在异步回调中获取最新的状态值
  // 注意：width 和 height 的 refs 由 setWidthWithRef 和 setHeightWithRef 直接更新
  // 初始值使用默认值，确保即使没有设置也有有效值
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
    overrideWorkflowSettingsRef.current = overrideWorkflowSettings
  }, [overrideWorkflowSettings])

  const setOverrideWorkflowSettingsWithRef = useCallback((value: boolean) => {
    overrideWorkflowSettingsRef.current = value
    setOverrideWorkflowSettingsState(value)
  }, [])


  // 注意：width 和 height 的 refs 更新由 setWidthWithRef 和 setHeightWithRef 处理
  // 不需要在这里用 useEffect 更新，因为：
  // 1. setWidthWithRef 已经同步更新了 refs
  // 2. useEffect 的异步执行可能会覆盖 setWidthWithRef 设置的值
  // 3. 如果在这里更新，可能会导致时序问题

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

  // 创建包装的 setWorkflow 函数，确保在更新状态的同时立即更新 ref
  // 这样可以避免在用户选择工作流后立即生成时使用旧值的问题
  const setWorkflowWithRef = useCallback((value: string) => {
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

  //修改
  // Load config and generations on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        // 1. 加载配置 (这个依然读本地缓存，因为 API Key 等设置是保存在浏览器的)
        const savedConfig = await textToImageStorage.getConfig()
        setConfig(savedConfig)

        // 👇👇👇【核心修改开始】👇👇👇
        // 以前是：const recentGenerations = await textToImageStorage.getRecentGenerations(10)
        // 现在改成：从后端 API 获取最新的数据库记录
        
        try {
          // console.log('⏰ 开始模拟 3秒 网络延迟...');
          // await new Promise(resolve => setTimeout(resolve, 3000));

          // 调用我们在 generate/route.ts 里新写的 GET 接口
          const response = await fetch('/api/text-to-image/generate', {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
            }
          })

          if (response.ok) {
            const result = await response.json()
            if (result.success && Array.isArray(result.data)) {
              // 把数据库返回的数据，转换成前端 UI 需要的格式
              const dbGenerations = result.data.map((item: any) => ({
                id: item.id,            // 数据库里的 generationId
                jobId: item.jobId,      // ComfyUI 的任务 ID
                prompt: item.prompt,
                workflow: item.workflow || 'default',
                width: item.width || 1024,
                height: item.height || 1024,
                status: item.status,    // 'pending', 'success', 'failed'
                // 如果有 URL (MinIO地址)，就放进数组；没有就是空数组
                images: item.url ? [item.url] : [],
                timestamp: new Date(item.createdAt).getTime(),
                message: item.status === 'success' ? 'Generation completed' : 'Processing...',
                // 其他参数给个默认值，防止 UI 报错
                steps: 20,
                cfgScale: 7,
              }))

              console.log('[useTextToImage] 已从数据库同步历史记录:', dbGenerations.length, '条')
              setGenerations(dbGenerations)
            }
          } else {
             // 如果没登录 (401) 或者接口报错，就不加载历史记录，但不影响 Config
             console.warn('[useTextToImage] 无法加载云端历史记录:', response.status)
          }
        } catch (apiError) {
          console.error('[useTextToImage] 网络错误，无法连接历史记录接口:', apiError)
        }
        // 👆👆👆【核心修改结束】👆👆👆

      } catch (error) {
        console.error('Failed to load text-to-image data:', error)
        setError('Failed to load saved data')
      } finally {
        setIsInitializing(false)
      }
    }

    loadData()
  }, [])

  // Load workflows from API
  const loadWorkflows = useCallback(async (overrideConfig?: TextToImageConfig) => {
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
        // 过滤并规范化工作流名称，只显示 text2img_ 开头的
        const workflows = Array.isArray(data.workflows)
          ? data.workflows.filter((w: unknown) => typeof w === 'string' && w.trim().length > 0 && w.startsWith('text2img_'))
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
  }, [config.apiUrl, config.apiKey])

  // Load workflows when config is updated
  // 注意：当 saveConfig 调用时，它会直接调用 loadWorkflows(newConfig)，
  // 所以这个 useEffect 主要用于初始加载和外部配置变化
  useEffect(() => {
    // 如果正在从 saveConfig 加载工作流，跳过这个 useEffect
    if (isLoadingWorkflowsFromSaveRef.current) {
      return
    }

    if (config.apiUrl && config.apiKey) {
      // 使用最新的 config 值，确保获取到最新的 API URL 和 Key
      loadWorkflows(config)
    } else {
      // Clear workflows when API config is removed
      setAvailableWorkflows([])
    }
  }, [config.apiUrl, config.apiKey, loadWorkflows])

  // Ensure workflow is always valid when availableWorkflows changes
  // 只有在工作流列表不为空，且当前工作流为空或不在列表中时，才设置为第一个
  // 这样可以避免在用户已经选择了有效工作流时被重置
  useEffect(() => {
    if (availableWorkflows.length > 0) {
      // 如果当前工作流为空，或者不在可用列表中，才设置为第一个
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
  const saveConfig = useCallback(async (newConfig: TextToImageConfig) => {
    try {
      await textToImageStorage.saveConfig(newConfig)
      setError(null)

      // 当API配置更新时，先加载工作流（使用新配置），然后再更新状态
      // 这样可以避免 useEffect 使用旧的 config 值
      if (newConfig.apiUrl && newConfig.apiKey) {
        // 设置标志，防止 useEffect 重复调用
        isLoadingWorkflowsFromSaveRef.current = true
        try {
          // 先加载工作流，使用新的配置
          await loadWorkflows(newConfig)
        } finally {
          // 延迟重置标志，确保 useEffect 不会重复调用
          setTimeout(() => {
            isLoadingWorkflowsFromSaveRef.current = false
          }, 100)
        }
      } else {
        // 如果 API 配置被清除，清空工作流列表
        setAvailableWorkflows([])
      }

      // 最后更新状态
      setConfig(newConfig)
    } catch (error) {
      console.error('Failed to save config:', error)
      setError('Failed to save API configuration')
      isLoadingWorkflowsFromSaveRef.current = false
    }
  }, [loadWorkflows])

  // Poll job status
  //修改：给函数增加第三个参数 dbGenerationId
  const pollJobStatus = useCallback(async (jobId: string, generationId: string, dbGenerationId?: string) => {
    try {
      //修改，在 fetch 请求的 URL 末尾加上 &generationId=${dbGenerationId}
      const response = await fetch(`/api/text-to-image/status/${jobId}?apiUrl=${encodeURIComponent(config.apiUrl)}&apiKey=${encodeURIComponent(config.apiKey)}&generationId=${dbGenerationId}`, {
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

      // Find the current generation before updating (to preserve all fields)
      const currentGeneration = generations.find(gen => gen.id === generationId)

      // Update generation with new status
      setGenerations(prev => prev.map(gen =>
        gen.id === generationId
          ? {
              ...gen,
              status: data.status,
              progress: data.progress,
              currentStep: data.current_step,
              totalSteps: data.total_steps,
              message: data.message,
              images: processedImages,
              error: data.error,
              elapsedTime: data.elapsed_time,
              estimatedTime: data.estimated_time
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

        // Handle success/completed status with no images
        let finalStatus = data.status
        let finalError = data.error

        // 如果 completed 为 true 但 status 不是 success，将 status 映射为 success
        if (data.completed === true && data.status === 'completed') {
          finalStatus = 'success'
        }

        if ((data.completed === true || data.status === 'success' || data.status === 'completed') && (!data.images || data.images.length === 0)) {
          // Treat as completed but with a special message
          finalStatus = 'completed'
          finalError = 'Image generation completed successfully, but no images were returned. Please try adjusting your prompt or parameters and try again.'
        }

        // Save final generation to storage with processed image URLs
        // Build the final generation object using current generation + API response data
        if (currentGeneration) {
          await textToImageStorage.saveGeneration({
            ...currentGeneration,
            status: finalStatus,
            progress: data.progress,
            currentStep: data.current_step,
            totalSteps: data.total_steps,
            message: data.message,
            images: processedImages,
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

  // Generate image using ComfyUI API
  const generateImage = useCallback(async () => {
    if (!config.apiUrl || !config.apiKey) {
      setError('Please configure API settings first')
      return
    }

    // 使用 refs 获取最新值进行验证（完全依赖 ref，避免闭包问题）
    const currentPromptValue = promptRef.current.trim()
    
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

    console.log(`[generateImage] 🔍 工作流值检查:`, {
      workflowState: workflow,
      workflowRef: workflowRef.current,
      finalValue: currentWorkflowValue,
      hookInstanceId: hookInstanceId.current
    })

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

    // 关键修复：直接使用 refs 获取最新的状态值，避免闭包陷阱
    // refs 的值由 setWidthWithRef 和 setHeightWithRef 同步更新，始终是最新的
    // 不需要检查 undefined/null，因为 refs 的类型是 number，不会是 undefined
    let currentWidth = widthRef.current
    let currentHeight = heightRef.current
    
    // 调试：打印 refs 的值和详细信息
    console.log(`[generateImage] 🔴 紧急检查 - widthRef.current = ${widthRef.current}, heightRef.current = ${heightRef.current}`)
    console.log(`[generateImage] 🔴 紧急检查 - width state = ${width}, height state = ${height}`)
    console.log(`[generateImage] 🔴 紧急检查 - widthRef 对象:`, widthRef)
    console.log(`[generateImage] 🔴 紧急检查 - heightRef 对象:`, heightRef)
    console.log(`[generateImage] 🔴 紧急检查 - 当前时间戳: ${Date.now()}`)
    
    // 检查 refs 是否被意外重置
    console.log(`[generateImage] 🔍 Hook 实例 ID: ${hookInstanceId.current}`)
    if (currentWidth === 512 && currentHeight === 512) {
      console.log(`[generateImage] ⚠️ 警告：refs 的值是默认值 512，可能被重置了！`)
      console.log(`[generateImage] ⚠️ 检查：width state = ${width}, height state = ${height}`)
      console.log(`[generateImage] ⚠️ 检查：Hook 实例 ID = ${hookInstanceId.current}`)
      
      // 尝试从 DOM 直接读取输入框的值（最后的希望）
      if (typeof document !== 'undefined') {
        const widthInput = document.getElementById('width') as HTMLInputElement
        const heightInput = document.getElementById('height') as HTMLInputElement
        if (widthInput && widthInput.value) {
          const domWidth = parseInt(widthInput.value, 10)
          if (!isNaN(domWidth) && domWidth !== 512) {
            console.log(`[generateImage] 🔧 修复：从 DOM 读取 width = ${domWidth}`)
            widthRef.current = domWidth
            currentWidth = domWidth
          }
        }
        if (heightInput && heightInput.value) {
          const domHeight = parseInt(heightInput.value, 10)
          if (!isNaN(domHeight) && domHeight !== 512) {
            console.log(`[generateImage] 🔧 修复：从 DOM 读取 height = ${domHeight}`)
            heightRef.current = domHeight
            currentHeight = domHeight
          }
        }
      }
      
      // 如果 state 有值，使用 state 的值
      if (width && width !== 512) {
        console.log(`[generateImage] 🔧 修复：使用 width state 值 ${width}`)
        widthRef.current = width
        currentWidth = width
      }
      if (height && height !== 512) {
        console.log(`[generateImage] 🔧 修复：使用 height state 值 ${height}`)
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
    // 使用上面已经验证和修复的 currentWorkflowValue
    const currentWorkflow = currentWorkflowValue

    // 添加详细的调试日志以验证状态值
    console.log(`[generateImage] ========== 开始生成 ==========`)
    console.log(`[generateImage] 工作流值详细检查:`, {
      workflowState: workflow,
      workflowRef: workflowRef.current,
      currentWorkflow: currentWorkflow,
      availableWorkflows: availableWorkflows
    })
    console.log(`[generateImage] 当前状态值 (使用 refs):`, {
      prompt: currentPrompt,
      width: currentWidth,
      height: currentHeight,
      steps: currentSteps,
      cfgScale: currentCfgScale,
      seed: currentSeed,
      samplerName: currentSamplerName,
      batchSize: currentBatchSize,
      outputFormat: currentOutputFormat,
      workflow: currentWorkflow,
    })
    console.log(`[generateImage] 原始值对比:`, {
      rawWidthFromState: width,
      rawHeightFromState: height,
      rawWidthFromRef: widthRef.current,
      rawHeightFromRef: heightRef.current,
      widthType: typeof width,
      heightType: typeof height,
      widthRefType: typeof widthRef.current,
      heightRefType: typeof heightRef.current,
    })
    console.log(`[generateImage] 最终使用的值:`, {
      finalWidth: currentWidth,
      finalHeight: currentHeight,
      finalWidthType: typeof currentWidth,
      finalHeightType: typeof currentHeight,
    })
    console.log(`[generateImage] =================================`)

  
    // Create initial generation record
    const newGeneration: TextToImageGeneration = {
      id: generationId,
      prompt: currentPrompt,
      negativePrompt: currentNegativePrompt,
      workflow: currentWorkflow,
      width: currentWidth,
      height: currentHeight,
      steps: currentSteps,
      cfgScale: currentCfgScale,
      seed: currentSeed === -1 ? undefined : currentSeed,
      samplerName: currentSamplerName,
      batchSize: currentBatchSize,
      outputFormat: currentOutputFormat,
      images: [],
      timestamp: Date.now(),
      status: 'pending',
      progress: 0,
      message: 'Initializing...'
    }

    // Add to generations immediately
    setGenerations(prev => [newGeneration, ...prev])

    try {
      // 使用 refs 中的最新值构建请求数据，确保所有值都是最新的
      const requestData: any = {
        apiUrl: config.apiUrl,
        apiKey: config.apiKey,
        prompt: currentPrompt,
        negativePrompt: currentNegativePrompt,
        workflow: currentWorkflow
      }

      const shouldOverrideWorkflow = overrideWorkflowSettingsRef.current
      requestData.overrideWorkflowSettings = shouldOverrideWorkflow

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
      }

      // 输出完整的请求参数，便于分析
      console.log(`[generateImage] ========== 请求参数详情 ==========`)
      console.log(`[generateImage] API URL:`, requestData.apiUrl)
      console.log(`[generateImage] API Key:`, requestData.apiKey ? '***已设置***' : '***未设置***')
      console.log(`[generateImage] Prompt:`, requestData.prompt)
      console.log(`[generateImage] Negative Prompt:`, requestData.negativePrompt || '(无)')
      console.log(`[generateImage] Workflow:`, requestData.workflow)
      console.log(`[generateImage] Width:`, requestData.width, `(类型: ${typeof requestData.width})`)
      console.log(`[generateImage] Height:`, requestData.height, `(类型: ${typeof requestData.height})`)
      console.log(`[generateImage] Steps:`, requestData.steps)
      console.log(`[generateImage] CFG Scale:`, requestData.cfgScale)
      console.log(`[generateImage] Seed:`, requestData.seed)
      console.log(`[generateImage] Sampler Name:`, requestData.samplerName)
      console.log(`[generateImage] Batch Size:`, requestData.batchSize)
      console.log(`[generateImage] Output Format:`, requestData.outputFormat)
      console.log(`[generateImage] =================================`)
      
      // 输出完整的 JSON 请求体（便于复制）
      const requestBody = JSON.stringify(requestData, null, 2)
      console.log(`[generateImage] 📤 完整请求体 JSON:`)
      console.log(requestBody)
      
      // 只有在覆盖工作流高级设置时才验证宽高，避免未启用情况下的 undefined 报错
      if (shouldOverrideWorkflow) {
        if (typeof requestData.width !== 'number' || requestData.width < 64 || requestData.width > 2048) {
          console.log(`[generateImage] ❌ 无效的 width 值:`, requestData.width)
          throw new Error(`Invalid width: ${requestData.width}. Must be between 64 and 2048.`)
        }
        if (typeof requestData.height !== 'number' || requestData.height < 64 || requestData.height > 2048) {
          console.log(`[generateImage] ❌ 无效的 height 值:`, requestData.height)
          throw new Error(`Invalid height: ${requestData.height}. Must be between 64 and 2048.`)
        }
      }

      console.log(`[generateImage] 🚀 发送请求到: /api/text-to-image/generate`)
      
      // Call generation API
      const response = await fetch('/api/text-to-image/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData)
      })
      
      console.log(`[generateImage] 📥 收到响应:`, {
        status: response.status,
        statusText: response.statusText,
        ok: response.ok
      })

      if (!response.ok) {
        throw new Error(`Generation failed: ${response.status} ${response.statusText}`)
      }

      const data = await response.json()

      if (data.success && data.job_id) {
        // Update generation with job ID
        setGenerations(prev => prev.map(gen =>
          gen.id === generationId
            ? { ...gen, jobId: data.job_id, status: 'pending', message: 'Job submitted successfully' }
            : gen
        ))
        
        // 👇👇👇 修改这里 👇👇👇
        // 获取后端返回的数据库 ID (generationId)
        const dbGenerationId = data.generationId

        // Start polling for status updates
        const interval = setInterval(() => {
          // 把 dbGenerationId 传进去
          pollJobStatus(data.job_id, generationId, dbGenerationId)
        }, 2000) // Poll every 2 seconds
        // 👆👆👆 修改结束 👆👆👆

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

      setError(error instanceof Error ? error.message : 'Failed to generate image')
      setIsLoading(false)
    }
  }, [
    config.apiUrl,
    config.apiKey,
    overrideWorkflowSettings,
    // 注意：不包含 workflow、width、height 等状态值作为依赖项
    // 因为这些值通过 refs 获取，refs 会在 setter 时立即更新
    // 包含这些状态值会导致 generateImage 频繁重新创建，可能使用旧闭包
    pollJobStatus,
    generations
  ])

  // Cancel generation
  const cancelGeneration = useCallback(async (generationId: string, jobId?: string) => {
    if (!jobId) return

    try {
      const response = await fetch(`/api/text-to-image/cancel/${jobId}?apiUrl=${encodeURIComponent(config.apiUrl)}&apiKey=${encodeURIComponent(config.apiKey)}`, {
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
            ? { ...gen, status: 'cancelled', message: 'Generation cancelled' }
            : gen
        ))

        setIsLoading(false)
      }
    } catch (error) {
      console.error('Failed to cancel generation:', error)
    }
  }, [config.apiUrl, config.apiKey])

  // Retry generation
  const retryGeneration = useCallback(async (generation: TextToImageGeneration) => {
    // Set the generation parameters from the failed generation
    setPrompt(generation.prompt)
    setNegativePrompt(generation.negativePrompt || '')
    setWorkflowWithRef(generation.workflow)
    setWidth(generation.width || 512)
    setHeight(generation.height || 512)
    setSteps(generation.steps || 20)
    setCfgScale(generation.cfgScale || 7.0)
    setSeed(generation.seed || -1)
    setSamplerName(generation.samplerName || 'euler')
    setBatchSize(generation.batchSize || 1)
    setOutputFormat(generation.outputFormat || 'png')

    // Remove the failed generation and generate again
    setGenerations(prev => prev.filter(gen => gen.id !== generation.id))

    // Wait a moment for state to update
    setTimeout(() => {
      generateImage()
    }, 100)
  }, [generateImage, setWorkflowWithRef])

  //修改
  // Delete generation
  const deleteGeneration = useCallback(async (generationId: string) => {
    try {
      // 1. ⚡️ 乐观更新 (Optimistic UI Update)
      // 先在界面上移除，让用户感觉“秒删”，不用等服务器回应
      setGenerations(prev => prev.filter(gen => gen.id !== generationId))

      // 2. 🧹 清理本地轮询器 (如果还在生成中的话)
      const generation = generations.find(gen => gen.id === generationId)
      if (generation?.jobId) {
        const interval = pollingIntervalsRef.current.get(generation.jobId)
        if (interval) {
          clearInterval(interval)
          pollingIntervalsRef.current.delete(generation.jobId)
        }
      }

      // 3. 🧹 清理本地缓存
      await textToImageStorage.deleteGeneration(generationId)

      // 4. 📡 【新增】发送请求给后端，彻底删除数据库记录
      await fetch(`/api/text-to-image/generate?id=${generationId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        }
      })
      
      console.log(`[deleteGeneration] 成功删除记录: ${generationId}`)

    } catch (error) {
      console.error('Failed to delete generation:', error)
      // 如果后端删除失败，理论上应该把记录加回来通知用户，
      // 但对于删除操作，通常静默失败也没关系，下次刷新会自动同步回来
    }
  }, [generations])

  // Clear error
  const clearError = useCallback(() => {
    setError(null)
  }, [])

  // 创建包装的 setter 函数，确保在更新状态的同时立即更新 refs
  // 这是解决 React 闭包陷阱和状态更新时序问题的关键
  // 注意：先更新 ref，再更新状态，确保 ref 始终是最新的
  const setWidthWithRef = useCallback((value: number | undefined) => {
    // 如果 value 是 undefined 或 null，使用默认值
    // 否则直接使用 value（即使是 0 也是有效值）
    const actualValue = (value === undefined || value === null) 
      ? (DEFAULT_GENERATION_PARAMS.width ?? 512)
      : value
    // 先更新 ref，确保立即生效（这是关键！）
    const oldRefValue = widthRef.current
    widthRef.current = actualValue
    // 再更新状态（用于 UI 显示）
    setWidth(value)
    // 添加详细的调试日志
    console.log(`[setWidthWithRef] 🔵 更新 width:`, { 
      inputValue: value, 
      actualValue, 
      oldRefValue,
      newRefValue: widthRef.current,
      stateWillBe: value,
      timestamp: Date.now(),
      // 验证 ref 是否真的被更新了
      verifyRef: widthRef.current === actualValue ? '✅ 匹配' : '❌ 不匹配',
      refAddress: widthRef
    })
    
    // 立即验证 ref 是否被正确更新
    setTimeout(() => {
      console.log(`[setWidthWithRef] ⏰ 延迟验证 (100ms后): widthRef.current = ${widthRef.current}, 期望值 = ${actualValue}`)
    }, 100)
  }, [])

  const setHeightWithRef = useCallback((value: number | undefined) => {
    // 如果 value 是 undefined 或 null，使用默认值
    // 否则直接使用 value（即使是 0 也是有效值）
    const actualValue = (value === undefined || value === null)
      ? (DEFAULT_GENERATION_PARAMS.height ?? 512)
      : value
    // 先更新 ref，确保立即生效（这是关键！）
    const oldRefValue = heightRef.current
    heightRef.current = actualValue
    // 再更新状态（用于 UI 显示）
    setHeight(value)
    // 添加详细的调试日志
    console.log(`[setHeightWithRef] 🔵 更新 height:`, { 
      inputValue: value, 
      actualValue, 
      oldRefValue,
      newRefValue: heightRef.current,
      stateWillBe: value,
      timestamp: Date.now(),
      // 验证 ref 是否真的被更新了
      verifyRef: heightRef.current === actualValue ? '✅ 匹配' : '❌ 不匹配',
      refAddress: heightRef
    })
    
    // 立即验证 ref 是否被正确更新
    setTimeout(() => {
      console.log(`[setHeightWithRef] ⏰ 延迟验证 (100ms后): heightRef.current = ${heightRef.current}, 期望值 = ${actualValue}`)
    }, 100)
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
    setWorkflow: setWorkflowWithRef, // 使用包装的 setter
    width,
    setWidth: setWidthWithRef, // 使用包装的 setter
    height,
    setHeight: setHeightWithRef, // 使用包装的 setter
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
    generateImage,
    cancelGeneration,
    retryGeneration,
    deleteGeneration,
    clearError
  }
}

export type UseTextToImageReturn = ReturnType<typeof useTextToImage>

// 在开发环境下，暴露调试工具到全局
if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
  // 这个会在组件挂载后通过 hook 实例设置
}
