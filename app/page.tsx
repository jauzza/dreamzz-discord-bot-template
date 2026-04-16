import { Background } from "@/components/background"
import { Footer } from "@/components/footer"
import { Newsletter } from "@/components/newsletter"

export default function Home() {
  return (
    <main className="h-screen w-full relative bg-background">
      <div className="absolute inset-0 z-0 pointer-events-none bg-gradient-to-br from-gray-900 via-gray-800 to-black">
        <Background src="/pc-wallpaper.jpeg" placeholder="/placeholder.svg" />
      </div>
      <div className="absolute inset-0 z-20 overflow-y-auto pointer-events-auto flex flex-col min-h-dvh relative">
        <div className="flex flex-1 flex-col items-center justify-center w-full min-h-0">
          <Newsletter />
        </div>
        <Footer />
      </div>
    </main>
  )
}
