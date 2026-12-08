"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Mail01Icon,
  LockPasswordIcon,
  ViewIcon,
  ViewOffSlashIcon,
  AlertCircleIcon,
  ArrowRight02Icon,
  Loading03Icon,
  SecurityCheckIcon,
} from "@hugeicons/core-free-icons";
import { login } from "@/lib/api/auth";
import {
  setAccessToken,
  setRefreshToken,
  setCurrentUser,
} from "@/lib/auth/token-store";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type LoginForm = z.infer<typeof loginSchema>;

const groupClass =
  "group/field flex h-12 items-stretch overflow-hidden rounded-xl border border-input bg-background transition-all hover:border-primary/40 focus-within:border-ring focus-within:bg-card focus-within:ring-4 focus-within:ring-ring/15 data-[invalid]:border-destructive data-[invalid]:ring-4 data-[invalid]:ring-destructive/10";

const tileClass =
  "flex w-12 shrink-0 items-center justify-center border-r border-input bg-muted/70 text-muted-foreground transition-colors group-focus-within/field:border-primary group-focus-within/field:bg-primary group-focus-within/field:text-primary-foreground group-data-[invalid]/field:border-destructive/40 group-data-[invalid]/field:bg-destructive/10 group-data-[invalid]/field:text-destructive";

const fieldInputClass =
  "min-w-0 flex-1 bg-transparent px-3.5 text-sm outline-none placeholder:text-muted-foreground/60 disabled:cursor-not-allowed disabled:opacity-50";

const labelClass =
  "text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  async function onSubmit(data: LoginForm) {
    setError(null);
    try {
      const auth = await login(data.email, data.password);
      setAccessToken(auth.accessToken, auth.accessTokenExpiresAt);
      setRefreshToken(auth.refreshToken, auth.refreshTokenExpiresAt);
      setCurrentUser(auth.userData);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-secondary px-4 py-10">
      {/* Background: grid + tan glows + monogram */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(245,242,236,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(245,242,236,0.05) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage:
            "radial-gradient(ellipse at center, black 10%, transparent 70%)",
          WebkitMaskImage:
            "radial-gradient(ellipse at center, black 10%, transparent 70%)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -left-40 -top-40 size-[32rem] rounded-full bg-primary/25 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-48 -right-32 size-[36rem] rounded-full bg-primary/20 blur-3xl"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -bottom-40 left-1/2 -translate-x-1/2 select-none text-[32rem] font-semibold leading-none text-secondary-foreground/[0.035]"
      >
        K
      </span>

      <div className="relative w-full max-w-[26rem] animate-in fade-in slide-in-from-bottom-3 duration-700">
        {/* Logo */}
        <div className="mb-7 flex justify-center">
          <Image
            src="/Klasiki Logo PNG White.png"
            alt="Klasiki"
            width={141}
            height={38}
            priority
            className="h-9 w-auto object-contain"
          />
        </div>

        {/* Card */}
        <div className="relative overflow-hidden rounded-2xl bg-card shadow-2xl shadow-black/40 ring-1 ring-white/10">
          <div className="h-1 w-full bg-gradient-to-r from-primary/40 via-primary to-primary/40" />

          <div className="p-7 sm:p-9">
            {/* Header */}
            <div className="mb-8 flex items-center gap-3.5">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
                <HugeiconsIcon
                  icon={SecurityCheckIcon}
                  size={22}
                  strokeWidth={1.6}
                />
              </div>
              <div>
                <h1 className="text-lg font-semibold leading-tight tracking-tight">
                  Admin sign in
                </h1>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Use your Klasiki staff account
                </p>
              </div>
            </div>

            <form
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              className="space-y-5"
            >
              {/* Email */}
              <div className="space-y-2">
                <label htmlFor="email" className={labelClass}>
                  Email
                </label>
                <div
                  className={groupClass}
                  data-invalid={errors.email ? "" : undefined}
                >
                  <span className={tileClass}>
                    <HugeiconsIcon
                      icon={Mail01Icon}
                      size={18}
                      strokeWidth={1.6}
                    />
                  </span>
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@klasiki.com"
                    aria-invalid={!!errors.email}
                    className={fieldInputClass}
                    {...register("email")}
                  />
                </div>
                {errors.email && (
                  <p className="text-xs text-destructive">
                    {errors.email.message}
                  </p>
                )}
              </div>

              {/* Password */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="password" className={labelClass}>
                    Password
                  </label>
                  {capsLock && (
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[0.625rem] font-semibold uppercase tracking-wider text-primary animate-in fade-in duration-150">
                      Caps Lock is on
                    </span>
                  )}
                </div>
                <div
                  className={groupClass}
                  data-invalid={errors.password ? "" : undefined}
                >
                  <span className={tileClass}>
                    <HugeiconsIcon
                      icon={LockPasswordIcon}
                      size={18}
                      strokeWidth={1.6}
                    />
                  </span>
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    aria-invalid={!!errors.password}
                    className={fieldInputClass}
                    onKeyDown={(e) =>
                      setCapsLock(e.getModifierState("CapsLock"))
                    }
                    onKeyUp={(e) =>
                      setCapsLock(e.getModifierState("CapsLock"))
                    }
                    {...register("password", {
                      onBlur: () => setCapsLock(false),
                    })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="flex w-11 shrink-0 items-center justify-center text-muted-foreground transition-colors hover:text-foreground focus-visible:text-primary focus-visible:outline-none"
                  >
                    <HugeiconsIcon
                      icon={showPassword ? ViewOffSlashIcon : ViewIcon}
                      size={18}
                      strokeWidth={1.6}
                    />
                  </button>
                </div>
                {errors.password && (
                  <p className="text-xs text-destructive">
                    {errors.password.message}
                  </p>
                )}
              </div>

              {/* Server error */}
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-destructive/10 px-3.5 py-3 text-sm text-destructive animate-in fade-in slide-in-from-top-1 duration-200"
                >
                  <HugeiconsIcon
                    icon={AlertCircleIcon}
                    size={17}
                    strokeWidth={1.6}
                    className="mt-0.5 shrink-0"
                  />
                  <span>{error}</span>
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="group relative flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-b from-primary to-primary/85 text-sm font-semibold text-primary-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.2),0_10px_24px_-8px_hsl(28_45%_38%/0.6)] transition-all hover:brightness-110 focus-visible:ring-4 focus-visible:ring-ring/25 focus-visible:outline-none active:translate-y-px disabled:cursor-not-allowed disabled:opacity-70 disabled:shadow-none"
              >
                {/* Hover shine */}
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent opacity-0 transition-all duration-700 group-hover:left-full group-hover:opacity-100"
                />
                {isSubmitting ? (
                  <>
                    <HugeiconsIcon
                      icon={Loading03Icon}
                      size={18}
                      strokeWidth={1.8}
                      className="animate-spin"
                    />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign in
                    <HugeiconsIcon
                      icon={ArrowRight02Icon}
                      size={18}
                      strokeWidth={1.8}
                      className="transition-transform group-hover:translate-x-1"
                    />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-secondary-foreground/40">
          © {new Date().getFullYear()} Klasiki · Authorized staff only
        </p>
      </div>
    </div>
  );
}