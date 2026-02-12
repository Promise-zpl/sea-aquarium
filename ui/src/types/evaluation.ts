export interface MessageEvaluation {
  messageId: string
  rating: number // 1-5 stars
  feedback?: string
  timestamp: Date
}

export interface CreateEvaluationRequest {
  messageId: string
  rating: number
  feedback?: string
}

export interface MessageFavorite {
  messageId: string
  isFavorite: boolean
  timestamp: Date
}