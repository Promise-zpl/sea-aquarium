'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { Slider } from '@/components/ui/slider'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { SimpleLanguageSelector } from '@/components/ui/language-selector'
import { useProviders } from '@/hooks/useProviders'
import { useSettings } from '@/hooks/useSettings'
import { useTranslation } from '@/hooks/useI18n'
import { ArrowLeft, Save, RotateCcw, Download, Upload, Trash2 } from 'lucide-react'
import Link from 'next/link'

interface SettingsData {
  theme: 'light' | 'dark' | 'system'
  fontSize: number
  autoSave: boolean
  defaultModel: string
  maxHistoryDays: number
  showTimestamps: boolean
  showModelInfo: boolean
  enableNotifications: boolean
  defaultProvider: string
  streamingEnabled: boolean
  autoScrollToBottom: boolean
  compactMode: boolean
}

export default function SettingsPage() {
  const { providers } = useProviders()
  const { settings, updateSetting, exportSettings, importSettings, resetToDefaults } = useSettings()
  const { t } = useTranslation()
  const [isDirty, setIsDirty] = useState(false)
  const [tempSettings, setTempSettings] = useState<SettingsData>({
    theme: 'system',
    fontSize: 14,
    autoSave: true,
    defaultModel: '',
    maxHistoryDays: 30,
    showTimestamps: true,
    showModelInfo: true,
    enableNotifications: true,
    defaultProvider: '',
    streamingEnabled: true,
    autoScrollToBottom: true,
    compactMode: false
  })

  useEffect(() => {
    if (settings) {
      setTempSettings({
        theme: settings.theme,
        fontSize: 14,
        autoSave: true,
        defaultModel: settings.defaultModel || '',
        maxHistoryDays: 30,
        showTimestamps: true,
        showModelInfo: true,
        enableNotifications: true,
        defaultProvider: settings.defaultProvider || '',
        streamingEnabled: settings.streamEnabled,
        autoScrollToBottom: true,
        compactMode: false
      })
    }
  }, [settings])

  const handleSettingChange = (key: keyof SettingsData, value: any) => {
    setTempSettings(prev => ({ ...prev, [key]: value }))
    setIsDirty(true)
  }

  const handleSave = async () => {
    try {
      // Update each setting individually using the correct updateSetting signature
      await updateSetting('theme', tempSettings.theme)
      await updateSetting('defaultModel', tempSettings.defaultModel)
      await updateSetting('defaultProvider', tempSettings.defaultProvider)
      await updateSetting('streamEnabled', tempSettings.streamingEnabled)

      setIsDirty(false)
    } catch (error) {
      console.error('Failed to save settings:', error)
    }
  }

  const handleReset = () => {
    if (confirm('Reset all settings to default values?')) {
      resetToDefaults()
      setIsDirty(false)
    }
  }

  const handleExport = async () => {
    try {
      await exportSettings()
    } catch (error) {
      console.error('Failed to export settings:', error)
    }
  }

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    try {
      await importSettings(file)
      setIsDirty(false)
    } catch (error) {
      console.error('Failed to import settings:', error)
    }
  }

  const handleClearData = () => {
    if (confirm('Clear all chat history and settings? This cannot be undone.')) {
      // This would need to be implemented in the settings hook
      localStorage.clear()
      sessionStorage.clear()
      window.location.reload()
    }
  }

  const activeProviders = providers.filter(p => p.enabled)

  return (
    <div className="container mx-auto py-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-4">
          <Link href="/chat">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              {t('settings.backToChat')}
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold">{t('settings.title')}</h1>
            <p className="text-muted-foreground">
              {t('settings.subtitle')}
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          {isDirty && (
            <Badge variant="default" className="text-xs">
              {t('settings.unsavedChanges')}
            </Badge>
          )}
          <Button onClick={handleSave} disabled={!isDirty}>
            <Save className="h-4 w-4 mr-2" />
            {t('common.save')}
          </Button>
        </div>
      </div>

      <Tabs defaultValue="appearance" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="appearance">{t('settings.appearance')}</TabsTrigger>
          <TabsTrigger value="behavior">{t('settings.general')}</TabsTrigger>
          <TabsTrigger value="providers">{t('nav.providers')}</TabsTrigger>
          <TabsTrigger value="data">{t('settings.data')}</TabsTrigger>
        </TabsList>

        {/* Appearance Settings */}
        <TabsContent value="appearance" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{t('settings.appearance.title')}</CardTitle>
              <CardDescription>
                {t('settings.appearance.description')}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Language */}
              <SimpleLanguageSelector />

              {/* Theme */}
              <div className="space-y-2">
                <Label>{t('settings.theme')}</Label>
                <div className="flex items-center space-x-4">
                  <select
                    value={tempSettings.theme}
                    onChange={(e) => handleSettingChange('theme', e.target.value)}
                    className="rounded-md border border-input bg-background px-3 py-2"
                  >
                    <option value="system">{t('settings.theme.system')}</option>
                    <option value="light">{t('settings.theme.light')}</option>
                    <option value="dark">{t('settings.theme.dark')}</option>
                  </select>
                  <span className="text-sm text-muted-foreground">
                    {tempSettings.theme === 'system'
                      ? t('settings.theme.systemDescription')
                      : tempSettings.theme === 'light'
                        ? t('settings.theme.lightDescription')
                        : t('settings.theme.darkDescription')
                    }
                  </span>
                </div>
              </div>

              {/* Font Size */}
              <div className="space-y-2">
                <Label>{t('settings.fontSize', { size: tempSettings.fontSize })}</Label>
                <Slider
                  value={[tempSettings.fontSize]}
                  onValueChange={(value) => handleSettingChange('fontSize', value[0])}
                  min={12}
                  max={20}
                  step={1}
                  className="w-full"
                />
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>{t('settings.fontSize.small')}</span>
                  <span>{t('settings.fontSize.large')}</span>
                </div>
              </div>

              {/* Compact Mode */}
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>{t('settings.compactMode')}</Label>
                  <p className="text-sm text-muted-foreground">
                    {t('settings.compactMode.description')}
                  </p>
                </div>
                <Switch
                  checked={tempSettings.compactMode}
                  onCheckedChange={(checked) => handleSettingChange('compactMode', checked)}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Behavior Settings */}
        <TabsContent value="behavior" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{t('settings.general.title')}</CardTitle>
              <CardDescription>
                {t('settings.general.description')}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Auto Save */}
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>{t('settings.autoSave')}</Label>
                  <p className="text-sm text-muted-foreground">
                    {t('settings.autoSave.description')}
                  </p>
                </div>
                <Switch
                  checked={tempSettings.autoSave}
                  onCheckedChange={(checked) => handleSettingChange('autoSave', checked)}
                />
              </div>

              {/* Auto Scroll */}
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>{t('settings.autoScroll')}</Label>
                  <p className="text-sm text-muted-foreground">
                    {t('settings.autoScroll.description')}
                  </p>
                </div>
                <Switch
                  checked={tempSettings.autoScrollToBottom}
                  onCheckedChange={(checked) => handleSettingChange('autoScrollToBottom', checked)}
                />
              </div>

              {/* Streaming */}
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>{t('settings.streaming')}</Label>
                  <p className="text-sm text-muted-foreground">
                    {t('settings.streaming.description')}
                  </p>
                </div>
                <Switch
                  checked={tempSettings.streamingEnabled}
                  onCheckedChange={(checked) => handleSettingChange('streamingEnabled', checked)}
                />
              </div>

              {/* Show Timestamps */}
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>{t('settings.showTimestamps')}</Label>
                  <p className="text-sm text-muted-foreground">
                    {t('settings.showTimestamps.description')}
                  </p>
                </div>
                <Switch
                  checked={tempSettings.showTimestamps}
                  onCheckedChange={(checked) => handleSettingChange('showTimestamps', checked)}
                />
              </div>

              {/* Show Model Info */}
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>{t('settings.showModelInfo')}</Label>
                  <p className="text-sm text-muted-foreground">
                    {t('settings.showModelInfo.description')}
                  </p>
                </div>
                <Switch
                  checked={tempSettings.showModelInfo}
                  onCheckedChange={(checked) => handleSettingChange('showModelInfo', checked)}
                />
              </div>

              {/* Notifications */}
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>{t('settings.notifications')}</Label>
                  <p className="text-sm text-muted-foreground">
                    {t('settings.notifications.description')}
                  </p>
                </div>
                <Switch
                  checked={tempSettings.enableNotifications}
                  onCheckedChange={(checked) => handleSettingChange('enableNotifications', checked)}
                />
              </div>

              {/* History Days */}
              <div className="space-y-2">
                <Label>{t('settings.historyRetention', { days: tempSettings.maxHistoryDays })}</Label>
                <Slider
                  value={[tempSettings.maxHistoryDays]}
                  onValueChange={(value) => handleSettingChange('maxHistoryDays', value[0])}
                  min={7}
                  max={365}
                  step={1}
                  className="w-full"
                />
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>{t('settings.historyRetention.week')}</span>
                  <span>{t('settings.historyRetention.year')}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Providers Settings */}
        <TabsContent value="providers" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{t('settings.providers.title')}</CardTitle>
              <CardDescription>
                {t('settings.providers.description')}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Default Provider */}
              <div className="space-y-2">
                <Label>{t('settings.defaultProvider')}</Label>
                <select
                  value={tempSettings.defaultProvider}
                  onChange={(e) => handleSettingChange('defaultProvider', e.target.value)}
                  className="rounded-md border border-input bg-background px-3 py-2"
                >
                  <option value="">{t('settings.defaultProvider.select')}</option>
                  {activeProviders.map(provider => (
                    <option key={provider.id} value={provider.id}>
                      {provider.name}
                    </option>
                  ))}
                </select>
                <p className="text-sm text-muted-foreground">
                  {t('settings.defaultProvider.description')}
                </p>
              </div>

              {/* Default Model */}
              <div className="space-y-2">
                <Label>{t('settings.defaultModel')}</Label>
                <Input
                  value={tempSettings.defaultModel}
                  onChange={(e) => handleSettingChange('defaultModel', e.target.value)}
                  placeholder={t('settings.defaultModel.placeholder')}
                  className="w-full"
                />
                <p className="text-sm text-muted-foreground">
                  {t('settings.defaultModel.description')}
                </p>
              </div>

              {/* Active Providers Summary */}
              <div className="space-y-2">
                <Label>{t('settings.activeProviders')}</Label>
                <div className="flex flex-wrap gap-2">
                  {activeProviders.length > 0 ? (
                    activeProviders.map(provider => (
                      <Badge key={provider.id} variant="secondary">
                        {provider.name} ({provider.models.length} {t('settings.models')})
                      </Badge>
                    ))
                  ) : (
                    <span className="text-sm text-muted-foreground">
                      {t('settings.noActiveProviders')}
                    </span>
                  )}
                </div>
                <Link href="/providers">
                  <Button variant="outline" size="sm">
                    {t('settings.manageProviders')}
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Data Management */}
        <TabsContent value="data" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            {/* Export/Import */}
            <Card>
              <CardHeader>
                <CardTitle>{t('settings.dataManagement.title')}</CardTitle>
                <CardDescription>
                  {t('settings.dataManagement.description')}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Button onClick={handleExport} className="w-full">
                    <Download className="h-4 w-4 mr-2" />
                    {t('settings.exportSettings')}
                  </Button>
                </div>
                <div>
                  <input
                    type="file"
                    accept=".json"
                    onChange={handleImport}
                    className="hidden"
                    id="import-settings"
                  />
                  <label htmlFor="import-settings">
                    <Button variant="outline" className="w-full">
                      <Upload className="h-4 w-4 mr-2" />
                      {t('settings.importSettings')}
                    </Button>
                  </label>
                </div>
              </CardContent>
            </Card>

            {/* Reset */}
            <Card>
              <CardHeader>
                <CardTitle>{t('settings.resetOptions.title')}</CardTitle>
                <CardDescription>
                  {t('settings.resetOptions.description')}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button onClick={handleReset} variant="outline" className="w-full">
                  <RotateCcw className="h-4 w-4 mr-2" />
                  {t('settings.resetToDefaults')}
                </Button>
                <Button onClick={handleClearData} variant="destructive" className="w-full">
                  <Trash2 className="h-4 w-4 mr-2" />
                  {t('settings.clearAllData')}
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}