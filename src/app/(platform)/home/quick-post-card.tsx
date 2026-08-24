'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Camera, ImagePlus, Send } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';

interface Props {
  userId: string;
  spaceId: string | null;
}

export function QuickPostCard({ userId, spaceId }: Props) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [caption, setCaption] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    if (!file) {
      setImageFile(null);
      setImagePreview(null);
      return;
    }

    if (!file.type.startsWith('image/')) {
      toast.error('Choose an image file');
      return;
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  async function createQuickPost() {
    const trimmedCaption = caption.trim();
    if (!spaceId) {
      toast.error('Forum space unavailable');
      return;
    }
    if (!userId || !trimmedCaption || !imageFile) return;

    setPosting(true);
    const supabase = createClient();
    const extension = imageFile.name.split('.').pop()?.toLowerCase() || 'jpg';
    const objectPath = `${userId}/${crypto.randomUUID()}.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from('forum-media')
      .upload(objectPath, imageFile, {
        cacheControl: '3600',
        contentType: imageFile.type,
        upsert: false,
      });

    if (uploadError) {
      toast.error(uploadError.message);
      setPosting(false);
      return;
    }

    const { data: publicUrl } = supabase.storage.from('forum-media').getPublicUrl(objectPath);
    const { error: postError } = await supabase.from('forum_posts').insert({
      space_id: spaceId,
      author_id: userId,
      title: trimmedCaption.slice(0, 80),
      body: trimmedCaption,
      media_url: publicUrl.publicUrl,
      media_type: 'image',
    });

    if (postError) {
      await supabase.storage.from('forum-media').remove([objectPath]);
      toast.error(postError.message);
    } else {
      toast.success('Posted to the forum');
      setCaption('');
      setImageFile(null);
      setImagePreview(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      router.refresh();
    }
    setPosting(false);
  }

  return (
    <Card className="border-teal-100 dark:border-teal-900/40">
      <CardContent className="pt-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 dark:bg-teal-900/20">
            <Camera className="h-5 w-5 text-teal-600 dark:text-teal-300" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1 space-y-3">
            <Textarea
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Share a quick update"
              maxLength={280}
              className="min-h-[72px] resize-none"
              aria-label="Quick post caption"
            />
            {imagePreview && (
              <div className="h-36 overflow-hidden rounded-lg bg-gray-100 dark:bg-harbor-800">
                <img src={imagePreview} alt="" className="h-full w-full object-cover" />
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={handleImageChange}
                  aria-label="Upload quick post image"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <ImagePlus className="mr-2 h-3.5 w-3.5" aria-hidden="true" />
                  Photo
                </Button>
                <span className="text-xs text-gray-500">{caption.length}/280</span>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={createQuickPost}
                disabled={posting || !caption.trim() || !imageFile || !spaceId}
              >
                <Send className="mr-2 h-3.5 w-3.5" aria-hidden="true" />
                {posting ? 'Posting...' : 'Post'}
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
