import { type HTMLInputTypeAttribute, type ReactNode } from "react";
import type { LoginFormData, SignupData } from "../type";

type AuthFormData = LoginFormData | SignupData;

export interface AuthField<T extends AuthFormData> {
  name: keyof T;
  type: HTMLInputTypeAttribute;
  label: string;
  placeholder: string;
  icon: ReactNode;
  autoComplete?: string;
  required?: boolean;
}

interface AuthFormProps<T extends AuthFormData> {
  onChange: (name: keyof T, value: string) => void;
  onSubmit: () => void;
  fields: AuthField<T>[];
  values: T;
  buttonText: string;
}

export const AuthForm = <T extends AuthFormData>({
  onChange,
  onSubmit,
  fields,
  values,
  buttonText,
}: AuthFormProps<T>) => {
  return (
    <form
      className="grid gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      {fields.map((field) => (
        <label
          className="flex h-[54px] items-center gap-3 rounded-[9px] border border-[#cfdaea] bg-white px-4 text-[#56667a] transition focus-within:border-[#1473ff] focus-within:shadow-[0_0_0_3px_rgba(20,115,255,0.12)]"
          key={String(field.name)}
        >
          <span className="sr-only">{field.label}</span>
          {field.icon}
          <input
            className="h-full w-full border-0 bg-transparent p-0 text-sm text-[#182230] outline-0 placeholder:text-[#8a99ad]"
            name={String(field.name)}
            type={field.type}
            value={String(values[field.name])}
            placeholder={field.placeholder}
            autoComplete={field.autoComplete}
            required={field.required}
            onChange={(event) => onChange(field.name, event.target.value)}
          />
        </label>
      ))}

      <button
        className="flex h-14 cursor-pointer items-center justify-center gap-3.5 rounded-[9px] border-0 bg-linear-to-r from-[#0873f9] to-[#005de9] text-base font-bold text-white shadow-[0_9px_22px_rgba(0,102,240,0.22)] transition hover:-translate-y-px hover:shadow-[0_12px_26px_rgba(0,102,240,0.28)]"
        type="submit"
      >
        <span>{buttonText}</span>
        <svg
          className="size-5 stroke-current stroke-[1.8]"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path d="M5 12h14M14 7l5 5-5 5" />
        </svg>
      </button>
    </form>
  );
};
