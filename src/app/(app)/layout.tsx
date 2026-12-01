import { Nav } from "@/components/Nav";
import { APP_NAME, DEMO_MODE } from "@/lib/config";

// Every screen shows personal, date-dependent data, so none are prebuilt.
export const dynamic = "force-dynamic";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Nav appName={APP_NAME} />
      <main className="mx-auto w-full max-w-5xl px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-32 sm:px-6 lg:pb-12 lg:pl-66 lg:max-w-[84rem] lg:pr-6 lg:pt-8">
        <div className="mx-auto max-w-5xl">
          {DEMO_MODE && (
            <p className="mb-4 rounded-2xl border border-cyan/30 bg-cyan/8 px-4 py-2.5 text-sm">
              You are seeing sample data. Add your Supabase keys to sign in and save your own.
            </p>
          )}
          {children}
        </div>
      </main>
    </>
  );
}
