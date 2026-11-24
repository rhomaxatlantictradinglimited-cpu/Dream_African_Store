import { createClient } from "@supabase/supabase-js";
import { loadEnv } from "./load-env";

loadEnv();

const email = process.argv[2];
const password = process.argv[3];
if (!email || !password) {
  console.error("Usage: npm run admin:create -- owner@example.com 'a-long-password'");
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local.");
  process.exit(1);
}

const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

async function main() {
  const existing = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
  if (existing.error) {
    console.error(existing.error.message);
    process.exit(1);
  }
  let user = existing.data.users.find((entry) => entry.email?.toLowerCase() === email.toLowerCase());
  if (!user) {
    const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    if (created.error || !created.data.user) {
      console.error(created.error?.message || "Could not create the user.");
      process.exit(1);
    }
    user = created.data.user;
  }
  const membership = await admin.from("admin_users").upsert({ user_id: user.id });
  if (membership.error) {
    console.error(membership.error.message);
    process.exit(1);
  }
  console.log(`Owner access granted to ${email}.`);
}

main();
