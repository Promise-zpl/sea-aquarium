'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { useProviders } from '@/hooks'
import { useTranslation } from '@/hooks/useI18n'
import { Navigation } from '@/components/navigation'
import { ModelSelector } from '@/components/chat/model-selector'
import { MessageList } from '@/components/chat/message-list'
import { MessageInput } from '@/components/chat/message-input'
import { Sidebar } from '@/components/chat/sidebar'
import { ChatProvider, useChat } from '@/contexts/chat-context'
import { ChatMessage } from '@/types/chat'
import { chatStorage } from '@/lib/storage/chat-storage'
import { ModelInfo } from '@/types'
import { useModelSelector } from '@/hooks/useModelSelector'
import { EmptyState } from '@/components/ui/empty-state'
import { Bot, Sparkles, ArrowRight, MessageSquare } from 'lucide-react'
import { Button } from '@/components/ui/button'

// 暴露 chatStorage 到全局对象，便于控制台调试
if (typeof window !== 'undefined') {
  ;(window as any).chatStorage = chatStorage
}

function ChatContent() {
  const { t } = useTranslation()
  const searchParams = useSearchParams()
  const router = useRouter()
  const [sidebarOpen, setSidebarOpen] = useState(true)

  const { providers, activeProviders } = useProviders()

  // Use model selector hook for better state management
  const {
    availableModels,
    selectedModels,
    selectedModelsInfo,
    groupedModels,
    isLoading: modelsLoading,
    error: modelsError,
    toggleModel,
    clearSelection,
    selectMultiple,
    isModelSelected,
    canSelectMore
  } = useModelSelector({
    providers: activeProviders,
    maxSelections: 2,
    autoSelectFirst: false
  })

  // Auto-determine chat mode based on number of selected models
  const chatMode = selectedModels.length === 1 ? 'single' : 'comparison'

  const {
    currentSessionId,
    sessions,
    isLoading,
    error,
    createNewSession,
    sendMessage,
    clearError,
    setCurrentSession,
    stopAllStreaming
  } = useChat()

  // Handle URL session parameter
  useEffect(() => {
    const sessionId = searchParams.get('session')
    if (sessionId && sessionId !== currentSessionId) {
      setCurrentSession(sessionId)
    } else if (!sessionId && currentSessionId) {
      // No session parameter but we have a current session, clear it
      setCurrentSession(null)
      router.replace('/chat')
    }
  }, [searchParams, currentSessionId, setCurrentSession, stopAllStreaming])

  const currentSession = sessions.find(s => s.id === currentSessionId)

  // Auto-select models based on current session
  useEffect(() => {
    if (currentSession && currentSession.selectedModels && currentSession.selectedModels.length > 0) {
      // Check if the selected models match the session's models
      const sessionModelIds = currentSession.selectedModels.map(m => m.id).sort()
      const currentModelIds = selectedModels.sort()
      
      // Only update if models are different
      if (JSON.stringify(sessionModelIds) !== JSON.stringify(currentModelIds)) {
        console.log('[ChatPage] Auto-selecting models from session:', {
          sessionMode: currentSession.mode,
          sessionModels: currentSession.selectedModels.map(m => ({ id: m.id, name: m.name }))
        })
        
        // Clear current selection and select session models
        clearSelection()
        selectMultiple(sessionModelIds)
      }
    }
  }, [currentSession?.id, currentSession?.selectedModels])

  const handleSendMessage = async (message: string, images?: File[]) => {
    if ((!message.trim() && !images?.length) || selectedModelsInfo.length === 0) return

    const modelPayload = chatMode === 'single'
      ? selectedModelsInfo[0]
      : selectedModelsInfo

    if (!modelPayload) {
      console.warn('No model selected, message skipped.')
      return
    }

    try {
      clearError()

      // 消息内容（不包含图片标记）
      const messageContent = message.trim()
      
      // 将图片文件转换为 base64 格式
      let imageBase64Strings: string[] = []
      if (images && images.length > 0) {
        imageBase64Strings = await Promise.all(
          images.map(async (file) => {
            return new Promise<string>((resolve, reject) => {
              const reader = new FileReader()
              reader.onload = () => {
                const result = reader.result as string
                resolve(result) // 格式: data:image/jpeg;base64,/9j/4AAQSkZJRg...
              }
              reader.onerror = reject
              reader.readAsDataURL(file)
            })
          })
        )
      }
      
      // 构建标准多模态格式的消息
      let aiMessage: any
      if (imageBase64Strings.length > 0) {
        // 多模态格式：content 是数组
        const content: any[] = []
        
        // 添加文本部分（如果有）
        if (messageContent) {
          content.push({
            type: "text",
            text: messageContent
          })
        }
        
        // 添加图片部分
        imageBase64Strings.forEach(base64 => {
          content.push({
            type: "image_url",
            image_url: {
              url: base64
            }
          })
        })
        
        aiMessage = {
          role: 'user',
          content: content
        }
      } else {
        // 纯文本格式
        aiMessage = {
          role: 'user',
          content: messageContent
        }
      }

      // Create session if doesn't exist
      let sessionId = currentSessionId
      let isNewSession = false
      if (!sessionId) {
        // 为了存储，需要将 base64 转换为 URL（或保持原样）
        const imageUrls = imageBase64Strings // 使用 base64 作为 URL
        sessionId = await createNewSession(chatMode, modelPayload, messageContent, imageUrls)
        isNewSession = true

        // Navigate to URL immediately after session creation
        if (sessionId) {
          router.replace(`/chat?session=${sessionId}`)
          // Wait a moment for URL update and state to settle
          await new Promise(resolve => setTimeout(resolve, 100))
        }
      }

      // Send message after URL navigation (for existing sessions)
      if (!isNewSession && sessionId) {
        await sendMessage(sessionId, aiMessage, chatMode, modelPayload, false, imageBase64Strings)
      }
    } catch (error) {
      console.error('Failed to send message:', error)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      <Navigation />

      <div className="flex h-[calc(100vh-64px)]">
        {/* Sidebar */}
        <div className={`${sidebarOpen ? 'w-80' : 'w-0'} transition-all duration-300 ease-in-out border-r border-slate-200/60 dark:border-slate-700/60 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm overflow-hidden flex-shrink-0`}>
          <Sidebar
            open={sidebarOpen}
            sessions={sessions}
            currentSessionId={currentSessionId}
            onSessionSelect={(sessionId) => {
              if (sessionId !== currentSessionId) {
                router.replace(`/chat?session=${sessionId}`)
              } else {
                router.replace('/chat')
              }
            }}
            onNewSession={() => {
              // Create a new session with default values (will be updated when user sends message)
              handleSendMessage('')
            }}
            isOpen={sidebarOpen}
            onOpenChange={setSidebarOpen}
          />
        </div>

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col bg-white dark:bg-slate-900 min-w-0">
          {/* Header */}
          <header className="flex-shrink-0 border-b border-slate-200/60 dark:border-slate-700/60 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm">
            <div className="flex items-center justify-between h-16 px-6">
              <div className="flex items-center space-x-4">
                {/* Sidebar Toggle */}
                <button
                  onClick={() => setSidebarOpen(!sidebarOpen)}
                  className="p-2.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-all duration-200 group"
                >
                  <svg
                    className="w-5 h-5 text-slate-500 group-hover:text-slate-700 dark:group-hover:text-slate-300 transition-colors"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                </button>

                {/* Title Area */}
                <div className="flex flex-col">
                  <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100 tracking-[-0.025em]">
                    {selectedModelsInfo.length === 1 ? t('chat.single.title') : t('chat.comparison.title')}
                  </h1>
                  {currentSession && (
                    <span className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                      {currentSession.title}
                    </span>
                  )}
                </div>
              </div>

              {/* Model Selector */}
              <div className="flex items-center" data-model-selector>
                <ModelSelector
                  selectedModels={selectedModels}
                  onSelectionChange={selectMultiple}
                  models={availableModels}
                  maxSelections={2}
                  disabled={modelsLoading}
                />
              </div>
            </div>
          </header>

          {/* Error Display */}
          {error && (
            <div className="mx-6 mt-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-xl shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <svg className="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span className="text-sm font-medium text-red-800 dark:text-red-200">{error}</span>
                </div>
                <button
                  onClick={clearError}
                  className="p-1 rounded-md hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
                >
                  <svg className="w-4 h-4 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
          )}

          {/* Chat Messages Container */}
          <div className="flex-1 overflow-hidden min-w-0">
            <div className="h-full w-full">
              {selectedModelsInfo.length === 0 && !currentSession ? (
                // 空状态：没有选择模型且没有会话
                <EmptyState
                  icon={Bot}
                  title={t('chat.empty.noModel.title') || '选择 AI 模型开始对话'}
                  description={t('chat.empty.noModel.description') || '请在上方选择一个或多个 AI 模型，然后开始你的对话'}
                  action={
                    <Button
                      onClick={() => {
                        // 滚动到模型选择器
                        const modelSelector = document.querySelector('[data-model-selector]')
                        if (modelSelector) {
                          modelSelector.scrollIntoView({ behavior: 'smooth', block: 'center' })
                          // 高亮提示
                          modelSelector.classList.add('ring-2', 'ring-primary', 'ring-offset-2')
                          setTimeout(() => {
                            modelSelector.classList.remove('ring-2', 'ring-primary', 'ring-offset-2')
                          }, 2000)
                        }
                      }}
                      className="mt-4"
                    >
                      <Sparkles className="mr-2 h-4 w-4" />
                      {t('chat.empty.selectModel') || '选择模型'}
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  }
                  className="h-full"
                />
              ) : currentSession && currentSession.messages.length === 0 ? (
                // 空状态：有会话但没有消息
                <EmptyState
                  icon={MessageSquare}
                  title={t('chat.empty.noMessages.title') || '开始对话'}
                  description={t('chat.empty.noMessages.description') || '在下方输入框中输入你的问题，开始与 AI 对话'}
                  className="h-full"
                />
              ) : chatMode === 'comparison' && selectedModelsInfo.length === 2 ? (
                // 对比模式：左右分屏布局
                <div className="h-full flex">
                  {selectedModelsInfo.map((modelInfo, index) => (
                    <div key={modelInfo.id} className={`flex-1 border-r-2 border-slate-300/60 dark:border-slate-600/60 last:border-r-0 ${
                      index === 0 
                        ? 'bg-gradient-to-br from-blue-50/50 via-blue-50/20 to-white dark:from-blue-950/30 dark:via-blue-900/10 dark:to-slate-900 border-blue-200/40 dark:border-blue-800/40' 
                        : 'bg-gradient-to-bl from-green-50/50 via-green-50/20 to-white dark:from-green-950/30 dark:via-green-900/10 dark:to-slate-900 border-green-200/40 dark:border-green-800/40'
                    }`}>
                      {/* 对比模式标题栏 */}
                      <div className="flex-shrink-0 px-6 py-4 border-b border-slate-200/60 dark:border-slate-700/60 bg-white/70 dark:bg-slate-900/70 backdrop-blur-sm">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            {/* 状态指示器 */}
                            <div className="relative">
                              <div className={`w-3 h-3 rounded-full ${
                                index === 0 ? 'bg-blue-500' : 'bg-green-500'
                              }`}>
                                <div className={`absolute inset-0 rounded-full animate-ping ${
                                  index === 0 ? 'bg-blue-400' : 'bg-green-400'
                                } opacity-75`}></div>
                              </div>
                            </div>
                            {/* 模型信息 */}
                            <div>
                              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                                {modelInfo.displayName}
                              </h3>
                              <div className="flex items-center space-x-2 mt-0.5">
                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                  {modelInfo.providerName}
                                </span>
                                <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                                  {index === 0 ? '模型 A' : '模型 B'}
                                </span>
                              </div>
                            </div>
                          </div>
                          {/* 模型能力标签 */}
                          <div className="flex items-center space-x-2">
                            {modelInfo.capabilities?.slice(0, 2).map((capability) => (
                              <span key={capability} className="text-xs px-2 py-1 bg-gradient-to-r from-slate-100 to-slate-200 dark:from-slate-700 dark:to-slate-600 rounded-full text-slate-700 dark:text-slate-300">
                                {capability}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* 消息列表 - 使用 calc 减去标题栏高度 */}
                      <div className="h-[calc(100%-73px)]">
                        <MessageList
                          messages={currentSession?.messages}
                          sessionId={currentSessionId || undefined}
                          isLoading={isLoading}
                          className="h-full"
                          providerFilter={modelInfo.id}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                // 单模型模式：单列布局
                <div className="h-full">
                  <MessageList
                    messages={currentSession?.messages}
                    sessionId={currentSessionId || undefined}
                    isLoading={isLoading}
                    className="h-full"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Message Input Container */}
          <div className="flex-shrink-0 border-t border-slate-200/60 dark:border-slate-700/60 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm">
            <div className="p-6">
              <MessageInput
                onSend={handleSendMessage}
                disabled={selectedModelsInfo.length === 0 || isLoading}
                placeholder={selectedModelsInfo.length === 0
                  ? t('chat.input.placeholder_no_selection')
                  : chatMode === 'single'
                    ? t('chat.input.placeholder_single')
                    : t('chat.input.placeholder_comparison')
                }
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function ChatPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="relative">
            <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
            <Bot className="w-6 h-6 text-primary absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" />
          </div>
          <span className="text-slate-600 dark:text-slate-400 font-medium">加载中...</span>
        </div>
      </div>
    }>
      <ChatProvider>
        <ChatContent />
      </ChatProvider>
    </Suspense>
  )
}