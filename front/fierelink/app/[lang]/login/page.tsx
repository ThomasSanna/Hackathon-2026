import type { Metadata } from "next";
import { Suspense } from "react";

import { LoginForm } from "@/components/auth/login-form";
import { PageTitle } from "@/components/page-title";
import { getDictionary, getLocale } from "@/lib/i18n/dictionaries";

import { login } from "./actions";

type Props = PageProps<"/[lang]/login">;

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).login.title };
}

async function Form({ searchParams }: Pick<Props, "searchParams">) {
  const [{ next }, locale, dict] = await Promise.all([searchParams, getLocale(), getDictionary()]);
  return (
    <LoginForm
      action={login.bind(null, locale, typeof next === "string" ? next : "")}
      t={dict.login}
      common={dict.common}
      errors={dict.errors}
    />
  );
}

export default async function LoginPage({ searchParams }: Props) {
  const dict = await getDictionary();
  return (
    <>
      <PageTitle intro={dict.login.intro}>{dict.login.title}</PageTitle>
      <Suspense fallback={<p className="text-lg">{dict.common.loading}</p>}>
        <Form searchParams={searchParams} />
      </Suspense>
      <p className="mt-8 text-lg">{dict.login.noAccount}</p>
    </>
  );
}
