import { z } from 'zod';

export const sectionSchema = z.object({
    section_name: z.string().min(1, 'Nome da seção é obrigatório'),
    positive_local_styles: z.array(z.string()).min(0),
    negative_local_styles: z.array(z.string()).min(0),
    duration_ms: z.number().int().positive('Duração da seção deve ser um número inteiro positivo'),
    lines: z.array(z.string()).min(0),
});
export type Section = z.infer<typeof sectionSchema>;

export const vocalsSchema = z.object({
    enabled: z.boolean(),
    lyrics: z.string().min(1, 'Letras são obrigatórias se vocais estiverem habilitados'),
    language: z.string().min(1, 'Linguagem é obrigatória se vocais estiverem habilitados'),
});
export type Vocals = z.infer<typeof vocalsSchema>;

export const metadataSchema = z.object({
    source_prompt_chars: z.number().int().min(0).optional(),
    duration_seconds: z.number().int().min(1, 'Duração total em segundos deve ser positiva'),
});
export type Metadata = z.infer<typeof metadataSchema>;

export const compositionPlanSchema = z.object({
    positive_global_styles: z.array(z.string()).min(0),
    negative_global_styles: z.array(z.string()).min(0),
    sections: z.array(sectionSchema).min(1, 'Pelo menos uma seção é obrigatória'),
    vocals: vocalsSchema.optional(), // Vocals are optional
    metadata: metadataSchema.optional(), // Metadata is optional
});
export type CompositionPlanSchemaType = z.infer<typeof compositionPlanSchema>;

export const musicGenerateRequestSchema = z.object({
    model_id: z.string().optional(),
    finetune_id: z.string().optional(),
    composition_plan: compositionPlanSchema.optional(),
    prompt: z.string().max(4100).optional(),
    instrumental: z.boolean().optional(),
    duration_seconds: z.number().min(3).max(300).optional(),
}).refine(data => data.composition_plan || data.prompt, {
    message: "Either 'composition_plan' or 'prompt' must be provided",
    path: ["composition_plan", "prompt"],
});
export type MusicGenerateRequest = z.infer<typeof musicGenerateRequestSchema>;

export const planRequestSchema = z.object({
    prompt: z.string().min(10, 'Prompt deve ter pelo menos 10 caracteres').max(5000, 'Prompt muito longo'),
    duration: z.number().min(3, 'Duração mínima de 3 segundos').max(300, 'Duração máxima de 300 segundos'),
    mode: z.string().optional(),
});
export type PlanRequest = z.infer<typeof planRequestSchema>;

export interface CompositionPlanResponse {
    model_id: string;
    composition_plan: CompositionPlanSchemaType;
}