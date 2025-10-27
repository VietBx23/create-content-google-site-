
'use server';

import { z } from 'zod';
import {
  generateChineseArticle,
  type GenerateChineseArticleOutput,
} from '@/ai/flows/generate-chinese-article';

const ArticleSchema = z.object({
  mainKeyword: z.string({required_error: '请输入主关键词'}).min(1, '主关键词不能为空'),
  url: z.string({required_error: '请输入URL'}).min(1, 'URL不能为空'),
});

export type FormState = {
  status: 'error' | 'success';
  message: string;
  data?: GenerateChineseArticleOutput;
  errors?: {
    mainKeyword?: string[];
    url?: string[];
  };
} | null;

export async function createArticleAction(
  prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const validatedFields = ArticleSchema.safeParse({
    mainKeyword: formData.get('mainKeyword'),
    url: formData.get('url'),
  });

  if (!validatedFields.success) {
    const fieldErrors = validatedFields.error.flatten().fieldErrors;
    return {
      status: 'error',
      message: '表单验证失败，请检查您的输入。',
      errors: fieldErrors,
    };
  }

  const displayUrl = validatedFields.data.url;
  let fullUrl = displayUrl;
  if (!fullUrl.startsWith('http://') && !fullUrl.startsWith('https://')) {
    fullUrl = 'https://' + fullUrl;
  }
  
  const aiInput = {
      mainKeyword: validatedFields.data.mainKeyword,
      url: fullUrl,
  }

  try {
    const result = await generateChineseArticle(aiInput);

    if (!result.title || !result.subKeywords || result.subKeywords.length === 0) {
      return { status: 'error', message: 'AI未能生成完整内容，请调整关键词后重试。' };
    }
    
    return { status: 'success', message: '生成成功！', data: result };
  } catch (error) {
    console.error('Error generating content:', error);
    return { status: 'error', message: 'AI服务暂时不可用，请稍后重试。' };
  }
}
