'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { AlertTriangle } from 'lucide-react'
import { useTranslation } from '@/hooks/useI18n'
import { Provider } from '@/types'

interface DeleteConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  provider: Provider | null
  onConfirm: () => Promise<void>
  isLoading?: boolean
}

export function DeleteConfirmDialog({
  open,
  onOpenChange,
  provider,
  onConfirm,
  isLoading = false,
}: DeleteConfirmDialogProps) {
  const { t } = useTranslation()
  const [confirmText, setConfirmText] = useState('')

  const handleConfirm = async () => {
    if (confirmText !== provider?.name) return

    try {
      await onConfirm()
      onOpenChange(false)
      setConfirmText('')
    } catch (error) {
      console.error('Failed to delete provider:', error)
    }
  }

  const handleClose = () => {
    if (!isLoading) {
      onOpenChange(false)
      setConfirmText('')
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2 text-destructive">
            <AlertTriangle className="h-5 w-5" />
            <span>{t('providers.deleteConfirmTitle')}</span>
          </DialogTitle>
          <DialogDescription>
            {t('providers.deleteConfirmMessage', { name: provider?.name || '' })}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="bg-destructive/10 border border-destructive/20 rounded-md p-3">
            <p className="text-sm text-muted-foreground">
              {t('providers.deleteConfirmWarning')}
            </p>
          </div>

          <div className="space-y-2">
            <label htmlFor="confirm-delete" className="text-sm font-medium">
              {t('providers.typeToConfirm')}
            </label>
            <input
              id="confirm-delete"
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder={provider?.name}
              className="w-full px-3 py-2 border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
              disabled={isLoading}
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={isLoading}
          >
            {t('providers.cancel')}
          </Button>
          <Button
            variant="destructive"
            onClick={handleConfirm}
            disabled={confirmText !== provider?.name || isLoading}
          >
            {isLoading && (
              <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            )}
            {t('providers.delete')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}