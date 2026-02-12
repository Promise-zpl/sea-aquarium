"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useTranslation } from "@/hooks/useI18n";
import {
  MessageCircle,
  History,
  Zap,
  Brain,
  BarChart3,
  Shield,
  ArrowRight,
  Star,
  Image as ImageIcon, // 避免与 next/image 混淆
  Palette,
  Upload,
  Video,
  Server,
  Lock,
  Layers,
  Settings
} from "lucide-react";

export default function Home() {
  const { t } = useTranslation();

  return (
    // 移除 min-h-screen，因为外层 DashboardLayout 已经处理了高度
    // 保留渐变背景，作为内容区的底色
    <div className="bg-gradient-to-b from-background via-background to-muted/30">
      
      {/* ❌ 已删除旧版 <nav> 顶栏 */}

      {/* Hero Section - 核心宣传区 */}
      <section className="py-24 px-4">
        <div className="container mx-auto text-center">
          <Badge className="mb-6 bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 border-blue-200 dark:border-blue-800 px-4 py-1.5 hover:bg-blue-100">
            <Shield className="h-3.5 w-3.5 mr-1.5" />
            {t("home.hero.badge") || "企业级安全认证"}
          </Badge>
          
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 text-foreground leading-tight tracking-tight">
            {t("home.hero.title")}
          </h1>
          
          <p className="text-xl md:text-2xl text-blue-600 dark:text-blue-400 font-medium mb-4">
            {t("home.hero.subtitle")}
          </p>
          
          <p className="text-lg text-muted-foreground mb-10 max-w-2xl mx-auto leading-relaxed">
            {t("home.hero.description")}
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            {/* 这里的跳转对应我们侧边栏的新功能 */}
            <Link href="/chat">
              <Button size="lg" className="text-lg px-8 h-12 shadow-md bg-blue-600 hover:bg-blue-700 transition-all">
                <MessageCircle className="mr-2 h-5 w-5" />
                {t("home.hero.startChatting")}
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            
            <Link href="/text-to-image">
              <Button size="lg" variant="outline" className="text-lg px-8 h-12 hover:bg-secondary/50">
                <Palette className="mr-2 h-5 w-5" />
                {t("home.hero.generateImages")}
              </Button>
            </Link>
          </div>
          
          <p className="text-sm text-muted-foreground mt-6">
            {t("home.hero.exploreMore") || "或在下方的功能卡片中探索更多 AI 能力"}
          </p>
        </div>
      </section>

      {/* Features Grid - 功能网格 */}
      <section className="py-20 px-4 bg-muted/30 border-y border-border/40">
        <div className="container mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-foreground">
              {t("home.features.title")}
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              {t("home.features.description")}
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* AI Chat */}
            <FeatureCard 
              icon={MessageCircle}
              title={t("home.features.chat.title")}
              description={t("home.features.chat.description")}
              href="/chat"
              buttonText={t("home.features.chat.start")}
            />

            {/* Text to Image */}
            <FeatureCard 
              icon={Palette}
              title={t("home.features.textToImage.title")}
              description={t("home.features.textToImage.description")}
              href="/text-to-image"
              buttonText={t("home.features.textToImage.start")}
              variant="outline"
            />

            {/* Image to Image */}
            <FeatureCard 
              icon={Upload}
              title={t("home.features.imageToImage.title")}
              description={t("home.features.imageToImage.description")}
              href="/image-to-image"
              buttonText={t("home.features.imageToImage.start")}
              variant="outline"
            />

            {/* Text to Video */}
            <FeatureCard 
              icon={Video}
              title={t("home.features.textToVideo.title")}
              description={t("home.features.textToVideo.description")}
              href="/text-to-video"
              buttonText={t("home.features.textToVideo.start")}
              variant="outline"
            />

            {/* Image to Video */}
            <div className="group relative overflow-hidden rounded-xl border bg-card p-6 hover:shadow-lg hover:border-primary/20 transition-all duration-300">
              <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-full -mr-12 -mt-12 group-hover:scale-150 transition-transform duration-500"></div>
              <div className="relative">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                  <div className="flex items-center">
                    <ImageIcon className="h-5 w-5 text-primary" />
                    <ArrowRight className="h-3 w-3 text-primary mx-0.5" />
                    <Video className="h-4 w-4 text-primary" />
                  </div>
                </div>
                <h3 className="text-xl font-semibold mb-2 text-foreground">
                  {t("home.features.imageToVideo.title")}
                </h3>
                <p className="text-muted-foreground mb-4 text-sm leading-relaxed">
                  {t("home.features.imageToVideo.description")}
                </p>
                <Link href="/image-to-video">
                  <Button variant="outline" className="w-full hover:bg-secondary">
                    {t("home.features.imageToVideo.start")}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </div>

            {/* Service Configuration */}
            <FeatureCard 
              icon={Server}
              title={t("home.features.providers.title")}
              description={t("home.features.providers.description")}
              href="/providers"
              buttonText={t("home.features.providers.start")}
              variant="outline"
            />

            {/* Chat History */}
            <FeatureCard 
              icon={History}
              title={t("home.features.history.title")}
              description={t("home.features.history.description")}
              href="/history"
              buttonText={t("home.features.history.start")}
              variant="outline"
            />

            {/* Analytics (Disabled) */}
            <div className="group relative overflow-hidden rounded-xl border bg-card p-6 opacity-80">
              <div className="relative">
                <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center mb-4">
                  <BarChart3 className="h-6 w-6 text-muted-foreground" />
                </div>
                <h3 className="text-xl font-semibold mb-2 text-foreground">
                  {t("home.features.analytics.title")}
                </h3>
                <p className="text-muted-foreground mb-4 text-sm leading-relaxed">
                  {t("home.features.analytics.description")}
                </p>
                <Button variant="ghost" className="w-full cursor-not-allowed" disabled>
                  Coming Soon
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Key Benefits - 优势介绍 */}
      <section className="py-20 px-4">
        <div className="container mx-auto">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold mb-8 text-foreground">
                {t("home.benefits.title")}
              </h2>
              <div className="space-y-6">
                <BenefitItem 
                  icon={Server} 
                  title={t("home.benefits.multiProvider.title")}
                  description={t("home.benefits.multiProvider.description")}
                />
                <BenefitItem 
                  icon={Layers} 
                  title={t("home.benefits.comparison.title")}
                  description={t("home.benefits.comparison.description")}
                />
                <BenefitItem 
                  icon={Lock} 
                  title={t("home.benefits.privacy.title")}
                  description={t("home.benefits.privacy.description")}
                />
                <BenefitItem 
                  icon={Zap} 
                  title={t("home.benefits.features.title")}
                  description={t("home.benefits.features.description")}
                />
              </div>
            </div>
            
            {/* Stats Grid */}
            <div className="grid grid-cols-2 gap-4">
              <StatCard icon={Shield} value="100%" label={t("home.stats.private")} />
              <StatCard icon={Layers} value="6+" label={t("home.stats.providers")} />
              <StatCard icon={MessageCircle} value="∞" label={t("home.stats.conversations")} />
              <StatCard icon={Server} value="Enterprise" label={t("home.stats.comparison")} />
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t bg-card/50 py-12 px-4 mt-auto">
        <div className="container mx-auto text-center">
          <div className="flex items-center justify-center space-x-2 mb-4">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <Brain className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold text-foreground">Sea Aquarium</span>
          </div>
          <p className="text-muted-foreground text-sm">
            {t("home.footer.description")}
          </p>
          <div className="mt-4 text-xs text-muted-foreground opacity-50">
            v{process.env.NEXT_PUBLIC_APP_VERSION || '1.0.0'}
          </div>
        </div>
      </footer>
    </div>
  );
}

// --- 辅助组件 (让代码更整洁) ---

function FeatureCard({ icon: Icon, title, description, href, buttonText, variant = "default" }: any) {
  return (
    <div className="group relative overflow-hidden rounded-xl border bg-card p-6 hover:shadow-lg hover:border-primary/20 transition-all duration-300">
      <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-full -mr-12 -mt-12 group-hover:scale-150 transition-transform duration-500"></div>
      <div className="relative">
        <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
          <Icon className="h-6 w-6 text-primary" />
        </div>
        <h3 className="text-xl font-semibold mb-2 text-foreground">{title}</h3>
        <p className="text-muted-foreground mb-4 text-sm leading-relaxed h-10 line-clamp-2">
          {description}
        </p>
        <Link href={href}>
          <Button variant={variant} className={`w-full ${variant === 'default' ? '' : 'hover:bg-secondary'}`}>
            {buttonText}
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </Link>
      </div>
    </div>
  )
}

function BenefitItem({ icon: Icon, title, description }: any) {
  return (
    <div className="flex items-start space-x-4">
      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
        <Icon className="h-5 w-5 text-primary" />
      </div>
      <div>
        <h3 className="font-semibold mb-1 text-foreground">{title}</h3>
        <p className="text-muted-foreground text-sm leading-relaxed">{description}</p>
      </div>
    </div>
  )
}

function StatCard({ icon: Icon, value, label }: any) {
  return (
    <div className="bg-card border rounded-xl p-6 hover:shadow-md transition-shadow">
      <Icon className="h-8 w-8 text-primary mb-3" />
      <div className="text-3xl font-bold text-foreground">{value}</div>
      <div className="text-sm text-muted-foreground mt-1">{label}</div>
    </div>
  )
}