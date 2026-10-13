import { forwardRef, type InputHTMLAttributes } from "react";

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
    label: string;
    error?: string | undefined;
    hint?: string | undefined;
};

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
    { label, error, hint, id, className = "", ...rest },
    ref,
) {
    const fieldId = id ?? rest.name;

    return (
        <div className="flex flex-col gap-1.5">
            <label htmlFor={fieldId} className="text-sm font-medium text-ink">
                {label}
            </label>
            <input
                ref={ref}
                id={fieldId}
                aria-invalid={error ? true : undefined}
                className={`rounded-lg border bg-paper px-3 py-2 text-sm text-ink placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${error ? "border-danger" : "border-border"} ${className}`}
                {...rest}
            />
            {error ? (
                <p className="text-sm text-danger" role="alert">
                    {error}
                </p>
            ) : hint ? (
                <p className="text-sm text-muted">{hint}</p>
            ) : null}
        </div>
    );
});
