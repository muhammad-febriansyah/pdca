import { Link } from '@inertiajs/react';
import { Inbox, Upload } from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { index as imports } from '@/routes/imports';

export function NoDataCard() {
    return (
        <Card>
            <EmptyState
                icon={Inbox}
                title="Belum ada data"
                description="Import file Excel untuk mengisi dashboard."
                action={
                    <Button asChild>
                        <Link href={imports()}>
                            <Upload /> Import data
                        </Link>
                    </Button>
                }
            />
        </Card>
    );
}
