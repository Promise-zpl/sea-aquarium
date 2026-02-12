export default function ImageToVideoLoading() {
  return (
    <div className="min-h-screen bg-background">
      <div className="flex">
        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex-1 overflow-y-auto">
            <div className="max-w-6xl mx-auto p-4 space-y-6">
              <div className="space-y-6">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div
                    key={`image-to-video-skeleton-${index}`}
                    className="rounded-xl border border-border/60 bg-card/40 p-4 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 space-y-2">
                        <div className="h-4 w-2/3 rounded-full bg-muted/40 animate-pulse" />
                        <div className="h-3 w-1/2 rounded-full bg-muted/30 animate-pulse" />
                        <div className="h-3 w-1/3 rounded-full bg-muted/20" />
                      </div>
                      <div className="h-6 w-16 rounded-full bg-muted/30 animate-pulse" />
                    </div>
                    <div className="mt-4">
                      <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-gradient-to-br from-muted/60 via-muted/30 to-muted/50">
                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.14),rgba(255,255,255,0.02),rgba(255,255,255,0))] animate-pulse" />
                      </div>
                    </div>
                    <div className="mt-4 flex items-center justify-between">
                      <div className="h-8 w-8 rounded-full bg-muted/40 animate-pulse" />
                      <div className="h-3 w-10 rounded-full bg-muted/30 animate-pulse" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
