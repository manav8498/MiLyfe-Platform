'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useAppStore } from '@/lib/store';

interface GuestConversionCtaProps {
  title: string;
  description: string;
}

export function GuestConversionCta({ title, description }: GuestConversionCtaProps) {
  const { user } = useAppStore();

  if (user) return null;

  return (
    <Card className="border-teal-200 bg-teal-50/70 dark:border-teal-900 dark:bg-teal-950/20">
      <CardContent className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-bold text-harbor-800 dark:text-white">{title}</h2>
          <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">{description}</p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Link href="/signup">
            <Button size="sm">
              Join
              <ArrowRight className="ml-1 h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </Link>
          <Link href="/login">
            <Button size="sm" variant="outline">Sign in</Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
