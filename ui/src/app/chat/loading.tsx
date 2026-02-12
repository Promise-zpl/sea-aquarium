export default function ChatLoading() {
  return (
    <div className="min-h-screen bg-background">
      <div className="flex">
        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex-1 overflow-y-auto">
            <div className="max-w-6xl mx-auto p-4 space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="rounded-xl border border-border/60 bg-card/40 p-4 shadow-sm">
                  <div className="h-10 w-32 rounded-full bg-muted/40 animate-pulse" />
                  <div className="mt-4 space-y-3">
                    {Array.from({ length: 5 }).map((_, index) => (
                      <div
                        key={`chat-thread-skeleton-${index}`}
                        className="h-12 rounded-lg bg-muted/30 animate-pulse"
                      />
                    ))}
                  </div>
                </div>
                <div className="lg:col-span-2 rounded-xl border border-border/60 bg-card/40 p-6 shadow-sm">
                  <div className="h-8 w-48 rounded-full bg-muted/40 animate-pulse" />
                  <div className="mt-6 space-y-4">
                    <div className="h-16 rounded-xl bg-muted/30 animate-pulse" />
                    <div className="h-20 rounded-xl bg-muted/30 animate-pulse" />
                    <div className="h-12 rounded-xl bg-muted/20" />
                  </div>
                  <div className="mt-8 h-12 rounded-full bg-muted/40 animate-pulse" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
