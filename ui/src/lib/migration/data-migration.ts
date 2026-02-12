
export interface MigrationResult {
  success: boolean
  migrated: number
  errors: string[]
  version: string
}

/**
 * 数据迁移管理器
 */
export class DataMigrationManager {
  private readonly MIGRATION_VERSION_KEY = 'ai_playground_migration_version'
  private readonly CURRENT_VERSION = '2.0.0' // 模型选择功能版本

  /**
   * 检查是否需要执行迁移
   */
  async needsMigration(): Promise<boolean> {
    try {
      const currentVersion = this.getCurrentVersion()
      return currentVersion !== this.CURRENT_VERSION
    } catch (error) {
      console.warn('Failed to check migration status:', error)
      return true // 如果检查失败，执行迁移以确保安全
    }
  }

  /**
   * 获取当前迁移版本
   */
  private getCurrentVersion(): string {
    if (typeof window === 'undefined') {
      return '0.0.0'
    }

    return localStorage.getItem(this.MIGRATION_VERSION_KEY) || '0.0.0'
  }

  /**
   * 设置迁移版本
   */
  private setMigrationVersion(version: string): void {
    if (typeof window === 'undefined') {
      return
    }

    localStorage.setItem(this.MIGRATION_VERSION_KEY, version)
  }

  /**
   * 执行数据迁移
   */
  async migrate(): Promise<MigrationResult> {
    console.log('Starting data migration...')

    const result: MigrationResult = {
      success: false,
      migrated: 0,
      errors: [],
      version: this.CURRENT_VERSION
    }

    try {
      const currentVersion = this.getCurrentVersion()
      console.log(`Current version: ${currentVersion}, Target version: ${this.CURRENT_VERSION}`)

      // 如果已经是最新版本，跳过迁移
      if (currentVersion === this.CURRENT_VERSION) {
        console.log('Data is already up to date')
        result.success = true
        return result
      }

      // 执行迁移步骤
      const migrationSteps = this.getMigrationSteps(currentVersion)

      for (const step of migrationSteps) {
        console.log(`Running migration step: ${step.name}`)

        try {
          const stepResult = await step.execute()
          result.migrated += stepResult.migrated
          result.errors.push(...stepResult.errors)

          if (!stepResult.success) {
            console.error(`Migration step failed: ${step.name}`, stepResult.errors)
          }
        } catch (error) {
          const errorMsg = `Migration step "${step.name}" failed: ${error}`
          console.error(errorMsg)
          result.errors.push(errorMsg)
        }
      }

      // 标记迁移完成
      this.setMigrationVersion(this.CURRENT_VERSION)
      result.success = result.errors.length === 0

      if (result.success) {
        console.log(`Data migration completed successfully. Migrated ${result.migrated} items.`)
      } else {
        console.error(`Data migration completed with ${result.errors.length} errors:`, result.errors)
      }

    } catch (error) {
      console.error('Data migration failed:', error)
      result.errors.push(`Migration failed: ${error}`)
    }

    return result
  }

  /**
   * 获取需要执行的迁移步骤
   */
  private getMigrationSteps(fromVersion: string): MigrationStep[] {
    const steps: MigrationStep[] = []

    // 如果是从 v2.0.0 之前迁移，需要执行模型相关迁移
    if (this.compareVersions(fromVersion, '2.0.0') < 0) {
      steps.push(new ModelSelectionMigrationStep())
    }

    return steps
  }

  /**
   * 比较版本号
   */
  private compareVersions(v1: string, v2: string): number {
    const normalize = (v: string) => v.split('.').map(n => parseInt(n, 10) || 0)
    const v1Parts = normalize(v1)
    const v2Parts = normalize(v2)

    for (let i = 0; i < Math.max(v1Parts.length, v2Parts.length); i++) {
      const v1Part = v1Parts[i] || 0
      const v2Part = v2Parts[i] || 0

      if (v1Part < v2Part) return -1
      if (v1Part > v2Part) return 1
    }

    return 0
  }

  /**
   * 强制重新迁移
   */
  async forceMigrate(): Promise<MigrationResult> {
    console.log('Force migrating all data...')

    try {
      // 清除迁移版本标记
      if (typeof window !== 'undefined') {
        localStorage.removeItem(this.MIGRATION_VERSION_KEY)
      }

      // 执行迁移
      return await this.migrate()
    } catch (error) {
      console.error('Force migration failed:', error)
      return {
        success: false,
        migrated: 0,
        errors: [`Force migration failed: ${error}`],
        version: this.CURRENT_VERSION
      }
    }
  }
}

/**
 * 迁移步骤接口
 */
interface MigrationStep {
  name: string
  execute(): Promise<{
    success: boolean
    migrated: number
    errors: string[]
  }>
}

/**
 * 模型选择迁移步骤（v1.0.0 -> v2.0.0）
 */
class ModelSelectionMigrationStep implements MigrationStep {
  name = 'Model Selection Migration'

  async execute(): Promise<{
    success: boolean
    migrated: number
    errors: string[]
  }> {
    try {
      // 这里可以添加特定于模型选择的迁移逻辑
      // 例如：更新存储的提供商数据，添加模型信息等

      console.log('Model selection migration completed')
      return {
        success: true,
        migrated: 0,
        errors: []
      }
    } catch (error) {
      return {
        success: false,
        migrated: 0,
        errors: [`Model selection migration failed: ${error}`]
      }
    }
  }
}

// 导出迁移管理器实例
export const dataMigrationManager = new DataMigrationManager()

/**
 * 应用启动时的迁移检查和执行
 */
export async function initializeAppWithMigration(): Promise<void> {
  try {
    if (await dataMigrationManager.needsMigration()) {
      console.log('🔄 Data migration is required...')
      const result = await dataMigrationManager.migrate()

      if (result.success) {
        console.log('✅ Data migration completed successfully')
      } else {
        console.error('❌ Data migration failed:', result.errors)

        // 在开发环境中，显示详细的错误信息
        if (process.env.NODE_ENV === 'development') {
          console.error('Migration errors details:', result.errors)
        }
      }
    } else {
      console.log('✅ No data migration needed')
    }
  } catch (error) {
    console.error('Failed to initialize app with migration:', error)
  }
}

/**
 * 手动触发迁移（用于开发工具）
 */
export async function runManualMigration(): Promise<MigrationResult> {
  console.log('🔄 Starting manual data migration...')
  return await dataMigrationManager.forceMigrate()
}
