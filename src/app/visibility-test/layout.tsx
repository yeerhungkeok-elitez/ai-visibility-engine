import { Sidebar } from '@/components/layout/Sidebar'

export default function VisibilityTestLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen overflow-hidden bg-surface">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden pl-64">
        {children}
      </div>
    </div>
  )
}
