import { Asset } from "@/types/asset";

export const MOCK_ASSETS: Asset[] = [
  // --- 图片数据 ---
  {
    id: '1',
    userId: 'u1',
    url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=800&auto=format&fit=crop',
    width: 800,
    height: 1200,
    mediaType: 'IMAGE',
    type: 'TEXT_TO_IMAGE',
    createdAt: '2026-01-26T10:00:00Z',
    isFavorite: true,
    params: {
      prompt: '赛博朋克风格的未来城市，霓虹灯，下雨的街道',
      model: 'GPT-OSS-20B',
      seed: 123456
    }
  },
  {
    id: '2',
    userId: 'u1',
    url: 'https://images.unsplash.com/photo-1620641788421-7a1c342ea42e?q=80&w=800&auto=format&fit=crop',
    width: 800,
    height: 800,
    mediaType: 'IMAGE',
    type: 'IMAGE_TO_IMAGE',
    createdAt: '2026-01-25T15:30:00Z',
    isFavorite: false,
    params: {
      prompt: '把这幅画变成梵高星空风格',
      model: 'Stable-Diffusion-XL',
      seed: 987654,
      sourceImageUrl: 'https://images.unsplash.com/photo-1620641788421-7a1c342ea42e'
    }
  },
  // --- 视频数据 ---
  {
    id: 'v1',
    userId: 'u1',
    url: 'https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?q=80&w=1000&auto=format&fit=crop', // 封面图
    width: 1920,
    height: 1080, // 16:9 横屏
    mediaType: 'VIDEO',
    type: 'TEXT_TO_VIDEO',
    duration: '00:04',
    createdAt: '2026-01-26T14:00:00Z', // 今天的视频
    isFavorite: false,
    params: {
      prompt: '无人机航拍，穿越崇山峻岭，4k，高帧率，电影感',
      model: 'SVD-XT',
      seed: 112233
    }
  },
  {
    id: 'v2',
    userId: 'u1',
    url: 'https://images.unsplash.com/photo-1518709766631-a6a7f45921c3?q=80&w=600&auto=format&fit=crop',
    width: 576,
    height: 1024, // 9:16 竖屏
    mediaType: 'VIDEO',
    type: 'IMAGE_TO_VIDEO',
    duration: '00:08',
    createdAt: '2026-01-24T09:00:00Z', // 前天的视频
    isFavorite: true,
    params: {
      prompt: '让画面里的雨滴动起来，慢动作',
      model: 'Gen-2',
      seed: 556677,
      sourceImageUrl: '...'
    }
  }
];