import { requireUser } from "@/server/auth";
import { sql } from "@/lib/db";
import { ProfileForm, PasswordForm } from "@/components/shop/AccountForms";
export default async function Profile() {
  const user = await requireUser("/account/profile");
  const [p] = await sql`select full_name, phone, to_char(birthday, 'YYYY-MM-DD') birthday, preferred_locale, marketing_opt_in from profiles where user_id = ${user.id}`;
  return <div><h1 className="mb-8 text-5xl text-burgundy">Profile & security</h1><p className="mb-6 text-sm text-espresso-soft">Signed in as {user.email}</p><ProfileForm p={p as any} /><h2 className="mb-4 mt-14 font-serif text-2xl text-burgundy">Change password</h2><PasswordForm /></div>;
}
