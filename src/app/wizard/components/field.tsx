import * as React from "react";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";

export type FieldProps = {
  label: React.ReactNode;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  required?: boolean;
  optional?: boolean;
  className?: string;
  children: React.ReactNode;
  htmlFor?: string;
};

export function Field({
  label,
  hint,
  error,
  required = false,
  optional = false,
  className,
  children,
  htmlFor,
}: FieldProps) {
  const reactId = React.useId();
  const id = htmlFor ?? `field-${reactId}`;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="flex items-baseline justify-between gap-2">
        <Label
          htmlFor={id}
          className="text-xs font-medium uppercase tracking-wider text-muted-foreground"
        >
          {label}
          {required && (
            <span
              aria-hidden="true"
              className="ml-1 text-destructive"
              title="Obligatorio"
            >
              *
            </span>
          )}
        </Label>
        {optional && !required && (
          <span className="text-[0.65rem] font-medium uppercase tracking-wider text-muted-foreground/70">
            Opcional
          </span>
        )}
      </div>
      {children}
      {hint && !error && (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p
          id={errorId}
          role="alert"
          className="text-xs font-medium text-destructive"
        >
          {error}
        </p>
      )}
    </div>
  );
}

export type FieldGroupProps = {
  className?: string;
  children: React.ReactNode;
};

export function FieldGroup({ className, children }: FieldGroupProps) {
  return (
    <div className={cn("grid gap-x-5 gap-y-5 sm:grid-cols-2", className)}>
      {children}
    </div>
  );
}

export type FieldStackProps = {
  className?: string;
  children: React.ReactNode;
};

export function FieldStack({ className, children }: FieldStackProps) {
  return <div className={cn("flex flex-col gap-5", className)}>{children}</div>;
}

export type InputProps = React.ComponentProps<"input"> & {
  invalid?: boolean;
  prefix?: React.ReactNode;
  suffix?: React.ReactNode;
};

export function TextInput({
  className,
  invalid,
  prefix,
  suffix,
  ...props
}: InputProps) {
  if (prefix || suffix) {
    return (
      <div
        className={cn(
          "flex h-10 w-full items-center rounded-lg border border-input bg-transparent transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50",
          invalid &&
            "border-destructive focus-within:border-destructive focus-within:ring-destructive/30",
          className,
        )}
      >
        {prefix && (
          <span className="flex h-full items-center pl-3 text-sm text-muted-foreground">
            {prefix}
          </span>
        )}
        <input
          {...props}
          className="h-full w-full min-w-0 flex-1 bg-transparent px-3 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
        />
        {suffix && (
          <span className="flex h-full items-center pr-3 text-sm text-muted-foreground">
            {suffix}
          </span>
        )}
      </div>
    );
  }
  return (
    <input
      {...props}
      className={cn(
        "h-10 w-full min-w-0 rounded-lg border border-input bg-transparent px-3 text-sm transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50",
        invalid &&
          "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/30",
        className,
      )}
    />
  );
}

export type SelectProps = React.ComponentProps<"select"> & {
  invalid?: boolean;
};

export function Select({ className, invalid, ...props }: SelectProps) {
  return (
    <select
      {...props}
      className={cn(
        "h-10 w-full min-w-0 rounded-lg border border-input bg-transparent px-3 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50",
        invalid &&
          "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/30",
        className,
      )}
    />
  );
}
