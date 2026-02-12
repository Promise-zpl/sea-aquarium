export default function AppLoading() {
  return (
    <div className="min-h-screen bg-background">
      <div className="flex flex-col">
        <div className="h-16 border-b border-border/60 bg-background/95" />
        <div className="flex">
          <div className="h-[calc(100vh-64px)] w-16 md:w-64 border-r border-border/60 bg-background" />
          <div className="flex-1 p-6">
            <div className="max-w-6xl mx-auto space-y-6">
              <div className="h-10 w-64 rounded-full bg-muted/40 animate-pulse" />
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div
                    key={`app-loading-${index}`}
                    className="rounded-xl border border-border/60 bg-card/40 p-4 shadow-sm"
                  >
                    <div className="h-5 w-2/3 rounded-full bg-muted/40 animate-pulse" />
                    <div className="mt-3 h-3 w-1/2 rounded-full bg-muted/30 animate-pulse" />
                    <div className="mt-4 aspect-video rounded-lg bg-muted/20 animate-pulse" />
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
