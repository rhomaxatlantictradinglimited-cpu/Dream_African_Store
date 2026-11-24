import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { loadEnv } from "./load-env";

loadEnv();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local.");
  process.exit(1);
}

const manifest = JSON.parse(readFileSync("supabase/seed-images/manifest.json", "utf8")) as {
  file: string;
  path: string;
}[];
const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

async function main() {
  for (const item of manifest) {
    const bytes = readFileSync(`supabase/seed-images/${item.file}`);
    const { error } = await admin.storage.from("product-images").upload(item.path, bytes, {
      contentType: "image/jpeg",
      upsert: true,
    });
    if (error) {
      console.error(`${item.path}: ${error.message}`);
      process.exit(1);
    }
    console.log(item.path);
  }
}

main();
