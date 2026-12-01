import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useInitials } from '@/hooks/use-initials';
import { cn } from '@/lib/utils';

export function UserAvatar({
    name,
    src,
    className,
}: {
    name: string;
    src?: string | null;
    className?: string;
}) {
    const getInitials = useInitials();

    return (
        <Avatar className={cn('size-9', className)}>
            <AvatarImage
                src={src ?? undefined}
                alt={name}
                className="object-cover"
            />
            <AvatarFallback>{getInitials(name)}</AvatarFallback>
        </Avatar>
    );
}
