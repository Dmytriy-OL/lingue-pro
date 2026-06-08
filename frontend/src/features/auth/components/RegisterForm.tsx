import { useState, type ReactNode } from "react";
import { useForm, type UseFormRegisterReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "react-router-dom";

import {
  useRegisterTeacher,
  useRegisterUser,
} from "@/features/auth/api/register";
import {
  registerTeacherSchema,
  registerUserSchema,
  type RegisterTeacherFormValues,
  type RegisterUserFormValues,
} from "@/features/auth/schemas/authSchemas";
import { GoogleLoginButton } from "./GoogleLoginButton";

type Role = "student" | "teacher";

export function RegisterForm() {
  const [role, setRole] = useState<Role>("student");
  const [sentTo, setSentTo] = useState<string | null>(null);

  return (
    <div className="flex w-full flex-col gap-4">
      <RoleSwitch current={role} onSwitch={setRole} />
      {role === "student" ? (
        <StudentForm sentTo={sentTo} setSentTo={setSentTo} />
      ) : (
        <TeacherForm sentTo={sentTo} setSentTo={setSentTo} />
      )}
      {!sentTo && (
        <>
          <div className="relative my-2">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">Or continue with</span>
            </div>
          </div>
          <GoogleLoginButton />
        </>
      )}
    </div>
  );
}

interface RoleSwitchProps {
  current: Role;
  onSwitch: (role: Role) => void;
}

function RoleSwitch({ current, onSwitch }: RoleSwitchProps) {
  const next: Role = current === "student" ? "teacher" : "student";
  return (
    <div className="flex items-center justify-between rounded-md border border-border bg-muted/50 p-1 text-sm">
      <span className="px-3 py-1.5 font-medium">
        I register as: <span className="capitalize">{current}</span>
      </span>
      <button
        type="button"
        onClick={() => onSwitch(next)}
        className="rounded-md bg-background px-3 py-1.5 font-medium shadow-sm"
      >
        Switch to {next}
      </button>
    </div>
  );
}

interface SharedProps {
  sentTo: string | null;
  setSentTo: (email: string | null) => void;
}

function StudentForm({ sentTo, setSentTo }: SharedProps) {
  const { mutateAsync, isPending, error } = useRegisterUser();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterUserFormValues>({
    resolver: zodResolver(registerUserSchema),
    defaultValues: {
      name: "",
      surname: "",
      email: "",
      password: "",
      accepted_terms: true,
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    await mutateAsync(values);
    setSentTo(values.email);
  });

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          id="name"
          label="Name"
          error={errors.name?.message}
          registerProps={register("name")}
        />
        <Field
          id="surname"
          label="Surname"
          error={errors.surname?.message}
          registerProps={register("surname")}
        />
      </div>

      <Field
        id="email"
        label="Email"
        type="email"
        autoComplete="email"
        error={errors.email?.message}
        registerProps={register("email")}
      />

      <Field
        id="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        error={errors.password?.message}
        registerProps={register("password")}
      />

      <CheckboxField
        label={
          <>
            I accept the{" "}
            <Link to="/terms" className="underline">
              Terms
            </Link>{" "}
            and{" "}
            <Link to="/privacy" className="underline">
              Privacy Policy
            </Link>
            .
          </>
        }
        error={errors.accepted_terms?.message}
        registerProps={register("accepted_terms")}
      />

      <Feedback error={error?.message} sentTo={sentTo} />

      <SubmitButton isPending={isPending} label="Create student account" />
    </form>
  );
}

function TeacherForm({ sentTo, setSentTo }: SharedProps) {
  const { mutateAsync, isPending, error } = useRegisterTeacher();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterTeacherFormValues>({
    resolver: zodResolver(registerTeacherSchema),
    defaultValues: {
      name: "",
      surname: "",
      email: "",
      password: "",
      accepted_terms: true,
      is_adult: true,
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    await mutateAsync(values);
    setSentTo(values.email);
  });

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          id="name"
          label="Name"
          error={errors.name?.message}
          registerProps={register("name")}
        />
        <Field
          id="surname"
          label="Surname"
          error={errors.surname?.message}
          registerProps={register("surname")}
        />
      </div>

      <Field
        id="email"
        label="Email"
        type="email"
        autoComplete="email"
        error={errors.email?.message}
        registerProps={register("email")}
      />

      <Field
        id="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        error={errors.password?.message}
        registerProps={register("password")}
      />

      <CheckboxField
        label={
          <>
            I accept the{" "}
            <Link to="/terms" className="underline">
              Terms
            </Link>{" "}
            and{" "}
            <Link to="/privacy" className="underline">
              Privacy Policy
            </Link>
            .
          </>
        }
        error={errors.accepted_terms?.message}
        registerProps={register("accepted_terms")}
      />

      <CheckboxField
        label="I confirm I am at least 18 years old."
        error={errors.is_adult?.message}
        registerProps={register("is_adult")}
      />

      <Feedback error={error?.message} sentTo={sentTo} />

      <SubmitButton isPending={isPending} label="Create teacher account" />
    </form>
  );
}

interface FieldProps {
  id: string;
  label: string;
  type?: string;
  autoComplete?: string;
  error?: string;
  registerProps: UseFormRegisterReturn;
}

function Field({
  id,
  label,
  type = "text",
  autoComplete,
  error,
  registerProps,
}: FieldProps) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        type={type}
        autoComplete={autoComplete}
        className="h-10 rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        {...registerProps}
      />
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}

interface CheckboxFieldProps {
  label: ReactNode;
  error?: string;
  registerProps: UseFormRegisterReturn;
}

function CheckboxField({ label, error, registerProps }: CheckboxFieldProps) {
  return (
    <>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" className="mt-1" {...registerProps} />
        <span>{label}</span>
      </label>
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </>
  );
}

function Feedback({
  error,
  sentTo,
}: {
  error?: string;
  sentTo: string | null;
}) {
  return (
    <>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {sentTo ? (
        <div className="space-y-2 rounded-md border border-border bg-muted/50 p-3 text-sm">
          <p>
            Verification link sent to <strong>{sentTo}</strong>. Check your inbox (and spam folder).
          </p>
          <p className="text-xs text-muted-foreground">
            Open the link from email to confirm your account. If the link does not open correctly,
            copy-paste it into the browser manually.
          </p>
          <p className="text-xs text-muted-foreground">
            After successful confirmation you can sign in with this email and password.
          </p>
        </div>
      ) : null}
    </>
  );
}

function SubmitButton({
  isPending,
  label,
}: {
  isPending: boolean;
  label: string;
}) {
  return (
    <>
      <button
        type="submit"
        disabled={isPending}
        className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-60"
      >
        {isPending ? "Creating…" : label}
      </button>
      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link to="/login" className="font-medium text-foreground underline">
          Sign in
        </Link>
      </p>
    </>
  );
}
