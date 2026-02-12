// ui/src/app/team/data.ts

export type TeamRole = 'OWNER' | 'ADMIN' | 'MEMBER';

export interface TeamMember {
  id: string;
  name: string;
  avatar: string;
  email: string;
  role: TeamRole;
  joinedAt: string;
  creditsUsed: number;
}

export const MOCK_TEAM_INFO = {
  id: 'team_001',
  name: 'Sea Aquarium 核心研发组',
  description: '专注于 AI 生成式艺术的探索与落地，共享 Prompt 和工作流。',
  plan: 'Pro Team',
  memberCount: 5,
  assetCount: 128,
  maxMembers: 20
};

export const MOCK_MEMBERS: TeamMember[] = [
  {
    id: '1',
    name: 'Promise',
    email: 'promise@sea.com',
    avatar: '', // 会用首字母 P
    role: 'OWNER',
    joinedAt: '2026-01-01',
    creditsUsed: 12500
  },
  {
    id: '2',
    name: 'Alex Design',
    email: 'alex@design.com',
    avatar: 'https://github.com/shadcn.png',
    role: 'ADMIN',
    joinedAt: '2026-01-05',
    creditsUsed: 3400
  },
  {
    id: '3',
    name: 'Sarah Dev',
    email: 'sarah@dev.com',
    avatar: '',
    role: 'MEMBER',
    joinedAt: '2026-01-12',
    creditsUsed: 890
  },
  {
    id: '4',
    name: 'Mike Marketing',
    email: 'mike@market.com',
    avatar: '',
    role: 'MEMBER',
    joinedAt: '2026-01-20',
    creditsUsed: 120
  }
];