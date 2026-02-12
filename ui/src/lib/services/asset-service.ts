// ui/src/lib/services/asset-service.ts
import { Asset } from '@/types/asset';
import { MOCK_ASSETS } from '@/app/assets/data';

const DB_KEY = 'sea_aquarium_assets_db';

class AssetService {
  // 模拟网络延迟
  private async delay(ms: number = 500) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // 获取本地存储的数据
  private getLocalData(): Asset[] {
    if (typeof window === 'undefined') return MOCK_ASSETS;
    const stored = localStorage.getItem(DB_KEY);
    return stored ? JSON.parse(stored) : MOCK_ASSETS;
  }

  // 1. 获取某用户的资产列表
  async getUserAssets(userId: string): Promise<Asset[]> {
    await this.delay(300); 
    const allAssets = this.getLocalData();
    
    // 简单过滤
    return allAssets
      .filter(asset => asset.userId === userId || !asset.userId) // 兼容 Mock 数据
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  // 2. 保存新资产 (核心方法)
  async createAsset(asset: Asset): Promise<Asset> {
    await this.delay(600); 
    
    const allAssets = this.getLocalData();
    allAssets.unshift(asset); // 插入到最前面
    
    if (typeof window !== 'undefined') {
      localStorage.setItem(DB_KEY, JSON.stringify(allAssets));
    }
    console.log('[Mock Cloud] Asset Saved Successfully:', asset.id);
    
    return asset;
  }
}

export const assetService = new AssetService();