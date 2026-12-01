import { FormField, TextField } from '@/components/form-field';
import { Textarea } from '@/components/ui/textarea';

type Contact = { phone: string; address: string };

export function ContactFields({
    data,
    errors,
    disabled,
    onChange,
}: {
    data: Contact;
    errors: Partial<Record<keyof Contact, string>>;
    disabled: boolean;
    onChange: (field: keyof Contact, value: string) => void;
}) {
    return (
        <>
            <TextField
                id="phone"
                label="Telepon"
                type="tel"
                placeholder="Contoh: 0812 3456 7890"
                autoComplete="tel"
                disabled={disabled}
                value={data.phone}
                onChange={(event) => onChange('phone', event.target.value)}
                error={errors.phone}
            />
            <FormField id="address" label="Alamat" error={errors.address}>
                <Textarea
                    id="address"
                    placeholder="Jalan, nomor, kota, kode pos"
                    autoComplete="street-address"
                    disabled={disabled}
                    value={data.address}
                    aria-invalid={errors.address ? true : undefined}
                    onChange={(event) =>
                        onChange('address', event.target.value)
                    }
                />
            </FormField>
        </>
    );
}
