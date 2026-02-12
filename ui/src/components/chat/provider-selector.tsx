'use client'

import { useState } from 'react'
import { Provider } from '@/types'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import { Badge } from '@/components/ui/badge'
import { useTranslation } from '@/hooks/useI18n'

interface ProviderSelectorProps {
  selectedProviders: string[]
  onSelectionChange: (providers: string[]) => void
  providers: Provider[]
}

export function ProviderSelector({
  selectedProviders,
  onSelectionChange,
  providers,
}: ProviderSelectorProps) {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)

  const handleProviderToggle = (providerId: string) => {
    // Support multi-selection with maximum of 2 providers
    if (selectedProviders.includes(providerId)) {
      onSelectionChange(selectedProviders.filter(id => id !== providerId))
    } else if (selectedProviders.length < 2) {
      onSelectionChange([...selectedProviders, providerId])
    }
    // If already have 2 providers, don't allow adding more
  }

  const getSelectedProvider = () => {
    return providers.find(p => p.id === selectedProviders[0])
  }

  const getDisplayText = () => {
    if (selectedProviders.length === 0) {
      return t('chat.provider.select.title')
    }

    if (selectedProviders.length === 1) {
      const provider = getSelectedProvider()
      return provider ? provider.name : t('chat.provider.select.title')
    }

    return t('chat.provider.selected')
  }

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className="min-w-[200px] justify-between"
          disabled={providers.length === 0}
        >
          <span className="truncate">{getDisplayText()}</span>
          <svg className="ml-2 h-4 w-4 shrink-0 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56" align="end">
        {providers.length === 0 ? (
          <div className="p-2 text-sm text-muted-foreground">
            {t('chat.provider.none.available')}
          </div>
        ) : (
          <>
            {providers.map((provider) => {
              const isSelected = selectedProviders.includes(provider.id)
              const isDisabled = selectedProviders.length >= 2 && !isSelected

              return (
                <DropdownMenuItem
                  key={provider.id}
                  onClick={() => !isDisabled && handleProviderToggle(provider.id)}
                  disabled={isDisabled}
                  className={`flex items-center justify-between p-3 ${
                    isDisabled ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                >
                  <div className="flex items-center space-x-2">
                    <div className={`w-2 h-2 rounded-full ${
                      isSelected ? 'bg-green-500' : 'bg-gray-400'
                    }`} />
                    <span className="font-medium">{provider.name}</span>
                  </div>

                  <Badge
                    variant={isSelected ? 'default' : isDisabled ? 'secondary' : 'outline'}
                    className="ml-auto"
                  >
                    {isSelected ? t('chat.provider.badge.selected') : isDisabled ? t('chat.provider.badge.max') : t('chat.provider.badge.select')}
                  </Badge>
                </DropdownMenuItem>
              )
            })}

            {selectedProviders.length > 0 && (
              <>
                <DropdownMenuSeparator />
                <div className="p-2">
                  <div className="text-xs text-muted-foreground mb-1">
                    {t('chat.provider.selected.list')}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {selectedProviders.map((providerId) => {
                      const provider = providers.find(p => p.id === providerId)
                      return provider ? (
                        <Badge key={providerId} variant="default" className="text-xs">
                          {provider.name}
                        </Badge>
                      ) : null
                    })}
                  </div>
                </div>
              </>
            )}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}