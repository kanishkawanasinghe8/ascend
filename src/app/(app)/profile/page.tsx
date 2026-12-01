import type { Metadata } from "next";
import { saveProfile, signOut } from "../actions";
import { ActionForm } from "@/components/ActionForm";
import { Card, Field, PageHeader } from "@/components/ui";
import { CURRENCY, DEMO_MODE } from "@/lib/config";
import { getProfile } from "@/lib/data";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const profile = await getProfile();
  return (
    <>
      <PageHeader title="Profile">{profile.email && <span className="chip">{profile.email}</span>}</PageHeader>
      <div className="grid max-w-xl gap-4">
        <Card>
          <ActionForm action={saveProfile} submit="Save changes" resetOnSave={false} className="grid grid-cols-1 gap-4">
            <Field label="Your name"><input name="display_name" maxLength={60} defaultValue={profile.display_name} autoComplete="name" className="field" /></Field>
            <Field label="Daily calorie goal (kcal)"><input type="number" name="calorie_goal" required min={500} max={10000} defaultValue={profile.calorie_goal} className="field" /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Sex (for body fat)">
                <select name="sex" defaultValue={profile.sex ?? ""} className="field">
                  <option value="">Not set</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </Field>
              <Field label="Height (cm)"><input type="number" name="height_cm" min={100} max={250} step="0.1" defaultValue={profile.height_cm ?? undefined} className="field" /></Field>
            </div>
            <Field label={`Monthly budget (${CURRENCY})`}><input type="number" step="0.01" name="monthly_budget" min={0} defaultValue={Number(profile.monthly_budget)} className="field" /></Field>
          </ActionForm>
        </Card>
        {!DEMO_MODE && (
          <form action={signOut}><button type="submit" className="btn btn-quiet w-full">Sign out</button></form>
        )}
      </div>
    </>
  );
}
