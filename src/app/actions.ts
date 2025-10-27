
'use server';

import { z } from 'zod';
import {
  generateChineseArticle,
  type GenerateChineseArticleOutput,
} from '@/ai/flows/generate-chinese-article';

const ArticleSchema = z.object({
  mainKeywords: z.string({required_error: '请输入主关键词'}).min(1, '主关键词不能为空'),
  url: z.string({required_error: '请输入URL'}).min(1, 'URL不能为空'),
});

export type ProcessedArticle = {
  originalKeyword: string;
  output: GenerateChineseArticleOutput;
};

export type FormState = {
  status: 'error' | 'success';
  message: string;
  data?: ProcessedArticle[];
  errors?: {
    mainKeywords?: string[];
    url?: string[];
  };
} | null;

export async function createArticleAction(
  prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const validatedFields = ArticleSchema.safeParse({
    mainKeywords: formData.get('mainKeywords'),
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
  
  const { mainKeywords, url } = validatedFields.data;

  const keywords = mainKeywords.split('\n').map(k => k.trim()).filter(k => k.length > 0);
  
  if (keywords.length === 0) {
      return {
          status: 'error',
          message: '请输入至少一个有效的主关键词。',
          errors: { mainKeywords: ['请输入至少一个有效的主关键词。'] },
      };
  }

  const displayUrl = url;
  let fullUrl = displayUrl;
  if (!fullUrl.startsWith('http://') && !fullUrl.startsWith('https://')) {
    fullUrl = 'https://' + fullUrl;
  }
  
  try {
    const results = await Promise.all(
        keywords.map(async (keyword) => {
            const aiInput = {
                mainKeyword: keyword,
                url: displayUrl,
            };
            const result = await generateChineseArticle(aiInput);
            return {
                originalKeyword: keyword,
                output: result,
            };
        })
    );

    const successfulResults = results.filter(r => r.output.title && r.output.subKeywords && r.output.subKeywords.length > 0);

    if (successfulResults.length === 0) {
      return { status: 'error', message: 'AI未能为任何关键词生成完整内容，请调整后重试。' };
    }
    
    return { status: 'success', message: `成功生成 ${successfulResults.length}/${keywords.length} 个内容！`, data: successfulResults };
  } catch (error) {
    console.error('Error generating content:', error);
    return { status: 'error', message: 'AI服务暂时不可用，请稍后重试。' };
  }
}
