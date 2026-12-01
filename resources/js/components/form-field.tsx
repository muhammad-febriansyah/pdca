import { CircleAlert, Eye, EyeOff } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useState } from 'react';
import type { ComponentProps, ReactNode } from 'react';
import {
    Field,
    FieldDescription,
    FieldError,
    FieldLabel,
} from '@/components/ui/field';
import {
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupInput,
} from '@/components/ui/input-group';

type BaseProps = {
    id: string;
    label: string;
    error?: string;
    description?: ReactNode;
    /** Shown on the right side of the label, for example a link. */
    labelAction?: ReactNode;
};

type TextFieldProps = BaseProps &
    Omit<ComponentProps<'input'>, 'id' | 'placeholder'> & {
        /** Every field must explain itself with an example or instruction. */
        placeholder: string;
        icon?: LucideIcon;
        trailing?: ReactNode;
    };

export function FormField({
    id,
    label,
    required,
    error,
    description,
    labelAction,
    children,
}: BaseProps & { required?: boolean; children: ReactNode }) {
    return (
        <Field data-invalid={error ? true : undefined}>
            <div className="flex items-center justify-between gap-3">
                <FieldLabel htmlFor={id} className="gap-1 text-foreground">
                    {label}
                    {required && (
                        <span aria-hidden="true" className="text-destructive">
                            *
                        </span>
                    )}
                </FieldLabel>
                {labelAction}
            </div>
            {children}
            {description && (
                <FieldDescription id={`${id}-description`} className="text-xs">
                    {description}
                </FieldDescription>
            )}
            {error && (
                <FieldError id={`${id}-error`}>
                    <CircleAlert />
                    {error}
                </FieldError>
            )}
        </Field>
    );
}

export function TextField({
    id,
    label,
    error,
    description,
    labelAction,
    icon: Icon,
    trailing,
    required,
    ...props
}: TextFieldProps) {
    const describedBy = [
        description && `${id}-description`,
        error && `${id}-error`,
    ]
        .filter(Boolean)
        .join(' ');

    return (
        <FormField
            id={id}
            label={label}
            required={required}
            error={error}
            description={description}
            labelAction={labelAction}
        >
            <InputGroup>
                {Icon && (
                    <InputGroupAddon>
                        <Icon />
                    </InputGroupAddon>
                )}
                <InputGroupInput
                    id={id}
                    required={required}
                    aria-required={required}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={describedBy || undefined}
                    {...props}
                />
                {trailing && (
                    <InputGroupAddon align="inline-end">
                        {trailing}
                    </InputGroupAddon>
                )}
            </InputGroup>
        </FormField>
    );
}

export function PasswordField(
    props: Omit<TextFieldProps, 'type' | 'trailing'>,
) {
    const [visible, setVisible] = useState(false);

    return (
        <TextField
            {...props}
            type={visible ? 'text' : 'password'}
            trailing={
                <InputGroupButton
                    size="icon-sm"
                    disabled={props.disabled}
                    aria-label={
                        visible ? 'Sembunyikan password' : 'Tampilkan password'
                    }
                    aria-pressed={visible}
                    onClick={() => setVisible((current) => !current)}
                >
                    {visible ? <EyeOff /> : <Eye />}
                </InputGroupButton>
            }
        />
    );
}
