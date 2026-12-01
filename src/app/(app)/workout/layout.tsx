import { WorkoutTabs } from "@/components/WorkoutTabs";

export default function WorkoutLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <WorkoutTabs />
      {children}
    </>
  );
}
