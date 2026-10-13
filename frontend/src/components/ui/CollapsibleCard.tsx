import { useState, type ReactNode } from "react";

import { Button } from "./Button.js";
import { Card } from "./Card.js";

type CollapsibleCardProps = {
    title: string;
    description?: string;
    summary: string;
    actionLabel: string;
    className?: string;
    children: (close: () => void) => ReactNode;
};

export function CollapsibleCard({
    title,
    description,
    summary,
    actionLabel,
    className,
    children,
}: CollapsibleCardProps) {
    const [isOpen, setIsOpen] = useState(false);

    if (!isOpen) {
        return (
            <Card title={title} className={className}>
                <div className="flex items-center justify-between gap-4">
                    <p className="text-sm text-muted">{summary}</p>
                    <Button
                        variant="secondary"
                        onClick={() => {
                            setIsOpen(true);
                        }}
                    >
                        {actionLabel}
                    </Button>
                </div>
            </Card>
        );
    }

    return (
        <Card title={title} description={description} className={className}>
            {children(() => {
                setIsOpen(false);
            })}
        </Card>
    );
}
