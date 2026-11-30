'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { verifyRoleForAction } from '@/lib/auth/require-role';
import { createClient } from '@/lib/supabase/server';

const MAX_PDF_BYTES = 5 * 1024 * 1024; // 5 MB

const uploadUrlSchema = z.object({
  fileName: z.string().min(1).max(200),
  contentType: z.literal('application/pdf'),
  fileSizeBytes: z.number().int().positive().max(MAX_PDF_BYTES),
});

const publishNoticeSchema = z.object({
  title_en: z.string().trim().min(5).max(240),
  title_bn: z.string().trim().max(240).optional().nullable(),
  body_en: z.string().trim().max(4000).optional().nullable(),
  body_bn: z.string().trim().max(4000).optional().nullable(),
  category: z.enum(['general', 'admission', 'exam', 'holiday', 'urgent']),
  target_class_ids: z.array(z.string().uuid()).optional().nullable(),
  attachment_path: z
    .string()
    .regex(/^notices\/\d{4}\/\d{2}\/[0-9a-f-]+\.pdf$/i)
    .optional()
    .nullable(),
  attachment_size_bytes: z.number().int().positive().max(MAX_PDF_BYTES).optional().nullable(),
  is_pinned: z.boolean().default(false),
  expires_at: z.string().datetime().optional().nullable(),
});

const deleteNoticeSchema = z.object({
  id: z.string().uuid(),
});

export async function createNoticeUploadUrlAction(input: z.infer<typeof uploadUrlSchema>) {
  const auth = await verifyRoleForAction(['super_admin', 'headmaster', 'office_admin'], {
    requireMfa: true,
  });
  if (!auth.ok) {
    return { ok: false as const, error: auth.error };
  }

  const parsed = uploadUrlSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: 'Invalid PDF metadata. Only PDF files up to 5 MB are allowed.',
    };
  }

  const now = new Date();
  const yyyy = String(now.getUTCFullYear());
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  const objectPath = `notices/${yyyy}/${mm}/${crypto.randomUUID()}.pdf`;

  const supabase = await createClient();
  const { data, error } = await supabase.storage
    .from('public-media')
    .createSignedUploadUrl(objectPath);

  if (error || !data) {
    return {
      ok: false as const,
      error: error?.message ?? 'Could not mint Supabase Storage signed upload URL.',
    };
  }

  return {
    ok: true as const,
    objectPath,
    signedUrl: data.signedUrl,
    token: data.token,
  };
}

export async function publishNoticeAction(input: z.infer<typeof publishNoticeSchema>) {
  const auth = await verifyRoleForAction(['super_admin', 'headmaster', 'office_admin'], {
    requireMfa: true,
  });
  if (!auth.ok) {
    return { ok: false as const, error: auth.error };
  }

  const parsed = publishNoticeSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? 'Invalid notice form submission.',
    };
  }

  const payload = parsed.data;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('notices')
    .insert({
      title_en: payload.title_en,
      title_bn: payload.title_bn || null,
      body_en: payload.body_en || null,
      body_bn: payload.body_bn || null,
      category: payload.category,
      target_class_ids:
        payload.target_class_ids && payload.target_class_ids.length > 0
          ? payload.target_class_ids
          : null,
      attachment_path: payload.attachment_path || null,
      attachment_size_bytes: payload.attachment_size_bytes || null,
      is_pinned: payload.is_pinned,
      expires_at: payload.expires_at || null,
      created_by: auth.context.userId,
    })
    .select('id')
    .single();

  if (error || !data) {
    return {
      ok: false as const,
      error: error?.message ?? 'Failed to save notice to database.',
    };
  }

  revalidatePath('/notices');
  revalidatePath('/');
  revalidatePath('/portal');

  return { ok: true as const, id: data.id };
}

export async function deleteNoticeAction(input: z.infer<typeof deleteNoticeSchema>) {
  const auth = await verifyRoleForAction(['super_admin', 'headmaster', 'office_admin'], {
    requireMfa: true,
  });
  if (!auth.ok) {
    return { ok: false as const, error: auth.error };
  }

  const parsed = deleteNoticeSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: 'Invalid notice ID.' };
  }

  const supabase = await createClient();
  const { error } = await supabase.from('notices').delete().eq('id', parsed.data.id);

  if (error) {
    return { ok: false as const, error: error.message };
  }

  revalidatePath('/notices');
  revalidatePath('/');
  revalidatePath('/portal');

  return { ok: true as const };
}
