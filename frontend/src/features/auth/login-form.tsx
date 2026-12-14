"use client";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Alert } from "@/components/ui/states";
import { ApiError } from "@/lib/api/client";
import { applyServerErrors, pesanError } from "@/lib/api/errors";
import { env } from "@/lib/env";
import { useLogin } from "./hooks";

const schema = z.object({
  username: z.string().trim().min(1, "Nama pengguna wajib diisi"),
  password: z.string().min(1, "Kata sandi wajib diisi"),
});
type Values = z.infer<typeof schema>;

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [show, setShow] = useState(false);
  const login = useLogin();
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { username: "", password: "" } });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((v) =>
    login.mutate(v, {
      onSuccess: () => {
        const next = params.get("next");
        router.replace(next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
      },
      onError: (err) => applyServerErrors(err, form.setError),
    }),
  );

  const err = login.error;
  const salahSandi = err instanceof ApiError && err.status === 401;

  return (
    <form onSubmit={onSubmit} noValidate className="mt-6 flex flex-col gap-5">
      {err && !(err instanceof ApiError && err.status === 422) && (
        <Alert title={salahSandi ? "Nama pengguna atau kata sandi salah" : "Belum bisa masuk"}>
          {salahSandi ? "Periksa lagi ejaan dan huruf besar-kecilnya." : pesanError(err)}
        </Alert>
      )}
      <Field label="Nama pengguna" error={errors.username?.message}>
        {({ id, describedBy, invalid }) => (
          <Input
            id={id}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            aria-describedby={describedBy}
            aria-invalid={invalid}
            {...form.register("username")}
          />
        )}
      </Field>
      <Field label="Kata sandi" error={errors.password?.message}>
        {({ id, describedBy, invalid }) => (
          <div className="relative">
            <Input
              id={id}
              type={show ? "text" : "password"}
              autoComplete="current-password"
              aria-describedby={describedBy}
              aria-invalid={invalid}
              className="pr-12"
              {...form.register("password")}
            />
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              className="absolute inset-y-0 right-0 grid w-12 place-items-center text-ink-2 hover:text-ink"
              aria-label={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
              aria-pressed={show}
            >
              {show ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
            </button>
          </div>
        )}
      </Field>
      <Button type="submit" block loading={login.isPending} className="mt-1">
        {login.isPending ? "Memeriksa…" : "Masuk"}
      </Button>
      {env.mocking && (
        <p className="rounded-[8px] bg-warn-tint px-3 py-2.5 text-sm text-warn">
          Mode data contoh. Masuk dengan <strong>admin</strong> / <strong>password</strong>.
        </p>
      )}
    </form>
  );
}
