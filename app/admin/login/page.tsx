import { signIn } from "@/app/admin/actions";
import { fieldClass, primaryClass } from "@/components/styles";
import { live } from "@/lib/request";

export const instant = false;

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await live();
  const query = await searchParams;
  const error = query.error === "forbidden"
    ? "This account is not a store owner."
    : query.error
      ? "The email or password was not accepted."
      : "";
  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <p className="font-serif text-xl tracking-[0.16em]">DREAM AFRICAN STORE</p>
      <h1 className="mt-6 font-serif text-5xl">Owner sign in</h1>
      {error ? <p className="mt-4 text-sm text-plum" role="alert">{error}</p> : null}
      <form action={signIn} className="mt-8 grid gap-4">
        <label className="text-sm font-medium" htmlFor="email">
          Email
          <input id="email" name="email" type="email" autoComplete="username" required className={fieldClass} />
        </label>
        <label className="text-sm font-medium" htmlFor="password">
          Password
          <input id="password" name="password" type="password" autoComplete="current-password" required className={fieldClass} />
        </label>
        <button className={primaryClass} type="submit">Sign in</button>
      </form>
    </main>
  );
}
