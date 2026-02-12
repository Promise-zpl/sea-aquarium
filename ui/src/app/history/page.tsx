'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { useChatHistory } from '@/hooks/useChatHistory'
import { useMessageEvaluation } from '@/hooks/useMessageEvaluation'
import { useChat } from '@/contexts/chat-context'
import { ChatProvider } from '@/contexts/chat-context'
import { ChatMessage } from '@/types/chat'
import {
  Search,
  Calendar,
  MessageSquare,
  Star,
  Bookmark,
  Filter,
  ArrowLeft,
  Trash2,
  Eye,
  MoreHorizontal
} from 'lucide-react'
import Link from 'next/link'
import { format } from 'date-fns'

type FilterType = 'all' | 'single' | 'comparison'
type SortType = 'newest' | 'oldest' | 'rating' | 'favorites'

function HistoryPageContent() {
  const [searchQuery, setSearchQuery] = useState('')
  const [filterType, setFilterType] = useState<FilterType>('all')
  const [sortType, setSortType] = useState<SortType>('newest')
  const [selectedSessions, setSelectedSessions] = useState<string[]>([])

  // useChatHistory available but not currently used

  const { sessions: chatSessions, deleteSession, isLoading } = useChat()

  // Use sessions from chat context
  const allSessions = chatSessions || []

  const {
    favoriteMessages,
    getRating,
    isFavoriteLocal
  } = useMessageEvaluation()

  // Filter and sort sessions
  const filteredSessions = allSessions
    .filter(session => {
      // Search filter
      if (searchQuery) {
        const searchLower = searchQuery.toLowerCase()
        return session.title.toLowerCase().includes(searchLower) ||
               session.messages.some((msg: ChatMessage) =>
                 msg.content.toLowerCase().includes(searchLower)
               )
      }

      // Type filter
      if (filterType === 'single' && session.providerIds) return false
      if (filterType === 'comparison' && !session.providerIds) return false

      return true
    })
    .sort((a, b) => {
      switch (sortType) {
        case 'newest':
          return b.createdAt.getTime() - a.createdAt.getTime()
        case 'oldest':
          return a.createdAt.getTime() - b.createdAt.getTime()
        case 'rating': {
          // Calculate average rating for each session
          const getAvgRating = (session: any) => {
            const ratings = session.messages
              .filter((msg: any) => msg.role === 'assistant')
              .map((msg: any) => getRating(msg.id))
              .filter((rating: any) => rating !== undefined)
            return ratings.length > 0
              ? ratings.reduce((sum: any, r: any) => sum + r, 0) / ratings.length
              : 0
          }
          return getAvgRating(b) - getAvgRating(a)
        }
        case 'favorites': {
          const getFavoriteCount = (session: any) => {
            return session.messages
              .filter((msg: any) => isFavoriteLocal(msg.id))
              .length
          }
          return getFavoriteCount(b) - getFavoriteCount(a)
        }
        default:
          return b.createdAt.getTime() - a.createdAt.getTime()
      }
    })

  const handleSelectSession = (sessionId: string) => {
    setSelectedSessions(prev =>
      prev.includes(sessionId)
        ? prev.filter(id => id !== sessionId)
        : [...prev, sessionId]
    )
  }

  const handleSelectAll = () => {
    if (selectedSessions.length === filteredSessions.length) {
      setSelectedSessions([])
    } else {
      setSelectedSessions(filteredSessions.map(session => session.id))
    }
  }

  const handleDeleteSelected = async () => {
    if (selectedSessions.length === 0) return

    if (confirm(`Delete ${selectedSessions.length} session${selectedSessions.length > 1 ? 's' : ''}? This cannot be undone.`)) {
      try {
        await Promise.all(selectedSessions.map(id => deleteSession(id)))
        setSelectedSessions([])
      } catch (error) {
        console.error('Failed to delete sessions:', error)
      }
    }
  }

  const handleDeleteSession = async (sessionId: string) => {
    if (confirm('Delete this session? This cannot be undone.')) {
      try {
        await deleteSession(sessionId)
      } catch (error) {
        console.error('Failed to delete session:', error)
      }
    }
  }

  const getSessionStats = (session: any) => {
    const messages = session.messages || []
    const userMessages = messages.filter((msg: any) => msg.role === 'user').length
    const aiResponses = messages.filter((msg: any) => msg.role === 'assistant').length
    const favoriteCount = messages.filter((msg: any) => isFavoriteLocal(msg.id)).length
    const avgRating = session.messages
      .filter((msg: any) => msg.role === 'assistant')
      .map((msg: any) => getRating(msg.id))
      .filter((rating: any) => rating !== undefined)
      .reduce((sum: any, r: any) => sum + r, 0) /
      (session.messages.filter((msg: any) => msg.role === 'assistant').length || 1)

    return { userMessages, aiResponses, favoriteCount, avgRating }
  }

  return (
    <div className="container mx-auto py-6 max-w-6xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-4">
          <Link href="/chat">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Chat
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold">Chat History</h1>
            <p className="text-muted-foreground">
              View and manage your conversation history
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-sm text-muted-foreground">
            {allSessions.length} session{allSessions.length !== 1 ? 's' : ''}
          </span>
          {selectedSessions.length > 0 && (
            <Button variant="destructive" size="sm" onClick={handleDeleteSelected}>
              <Trash2 className="h-4 w-4 mr-2" />
              Delete Selected ({selectedSessions.length})
            </Button>
          )}
        </div>
      </div>

      {/* Filters and Search */}
      <div className="flex flex-col gap-4 mb-6">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-4">
          {/* Type Filter */}
          <div className="flex items-center space-x-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as FilterType)}
              className="rounded-md border border-input bg-background px-3 py-1 text-sm"
            >
              <option value="all">All Types</option>
              <option value="single">Single AI</option>
              <option value="comparison">Multi-AI Comparison</option>
            </select>
          </div>

          {/* Sort */}
          <select
            value={sortType}
            onChange={(e) => setSortType(e.target.value as SortType)}
            className="rounded-md border border-input bg-background px-3 py-1 text-sm"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="rating">Highest Rated</option>
            <option value="favorites">Most Favorited</option>
          </select>

          {/* Select All */}
          {filteredSessions.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleSelectAll}
            >
              {selectedSessions.length === filteredSessions.length ? 'Deselect All' : 'Select All'}
            </Button>
          )}
        </div>
      </div>

      {/* Results */}
      {isLoading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading history...</p>
        </div>
      ) : filteredSessions.length === 0 ? (
        <div className="text-center py-12">
          <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">No conversations found</h3>
          <p className="text-muted-foreground">
            {searchQuery || filterType !== 'all'
              ? 'Try adjusting your search or filters'
              : 'Start a conversation to see it appear here'
            }
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredSessions.map((session) => {
            const stats = getSessionStats(session)
            const isSelected = selectedSessions.includes(session.id)

            return (
              <div
                key={session.id}
                className={`border rounded-lg p-4 hover:bg-accent/50 transition-colors ${
                  isSelected ? 'bg-accent border-accent-foreground' : ''
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-3">
                    {/* Checkbox */}
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => handleSelectSession(session.id)}
                      className="mt-1"
                    />

                    {/* Content */}
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        <h3 className="font-semibold">{session.title}</h3>
                        {session.providerIds && session.providerIds.length > 1 ? (
                          <Badge variant="secondary" className="text-xs">
                            Multi-AI
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-xs">
                            Single AI
                          </Badge>
                        )}
                      </div>

                      <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                        <div className="flex items-center space-x-1">
                          <Calendar className="h-3 w-3" />
                          {format(session.createdAt, 'MMM d, yyyy')}
                        </div>
                        <div className="flex items-center space-x-1">
                          <MessageSquare className="h-3 w-3" />
                          {stats.userMessages} user / {stats.aiResponses} AI messages
                        </div>
                        {stats.favoriteCount > 0 && (
                          <div className="flex items-center space-x-1 text-yellow-600">
                            <Bookmark className="h-3 w-3 fill-current" />
                            {stats.favoriteCount} favorited
                          </div>
                        )}
                        {stats.avgRating > 0 && (
                          <div className="flex items-center space-x-1">
                            <Star className="h-3 w-3 fill-current text-yellow-500" />
                            {stats.avgRating.toFixed(1)}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center space-x-2">
                    <Link href={`/chat?session=${session.id}`}>
                      <Button variant="ghost" size="sm">
                        <Eye className="h-4 w-4" />
                      </Button>
                    </Link>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteSession(session.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default function HistoryPage() {
  return (
    <ChatProvider>
      <HistoryPageContent />
    </ChatProvider>
  )
}