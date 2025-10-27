'use server';

/**
 * @fileOverview This file defines a Genkit flow for generating a Chinese title and related keywords based on a main keyword and a URL.
 *
 * - generateChineseArticle - A function that takes a main keyword and a URL, generates a main title and 5 sub-keywords.
 * - GenerateChineseArticleInput - The input type for the generateChineseArticle function.
 * - GenerateChineseArticleOutput - The return type for the generateChineseArticle function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateChineseArticleInputSchema = z.object({
  mainKeyword: z.string().describe('The main keyword for the article.'),
  url: z.string().describe('The URL to be embedded in the article.'),
});

export type GenerateChineseArticleInput = z.infer<typeof GenerateChineseArticleInputSchema>;

const GenerateChineseArticleOutputSchema = z.object({
  title: z.string().describe('The generated main title.'),
  subKeywords: z.array(z.string()).describe('The 5 generated sub-keywords.'),
});

export type GenerateChineseArticleOutput = z.infer<typeof GenerateChineseArticleOutputSchema>;

export async function generateChineseArticle(input: GenerateChineseArticleInput): Promise<GenerateChineseArticleOutput> {
  return generateChineseArticleFlow(input);
}

const generateTitlePrompt = ai.definePrompt({
  name: 'generateTitlePrompt',
  input: {schema: GenerateChineseArticleInputSchema},
  output: {schema: z.object({title: z.string().describe('The generated title.')})},
  prompt: `你是一位专业的中文内容营销专家。请根据以下格式和要求创建一段引人入胜的描述性标题：

格式：[主关键词]【网址：[URL]】[详细描述]

要求：
- "主关键词" 和 "URL" 将由用户提供。
- "[详细描述]" 部分必须是一段流畅、详细且吸引人的段落，长度约150-200个中文字符。
- 这段描述需要自然地介绍与主关键词相关的背景、优势或服务，就像一个网站或品牌的简介。
- 整个输出结果应该是一个完整的字符串，严格遵循上述格式，不要添加任何额外的文字、标题或解释。

主关键词: {{{mainKeyword}}}
URL: {{{url}}}`,
});

const generateSubKeywordsPrompt = ai.definePrompt({
    name: 'generateSubKeywordsPrompt',
    input: {schema: z.object({mainKeyword: z.string()})},
    output: {schema: z.object({subKeywords: z.array(z.string()).describe('An array of exactly 5 related Chinese keywords.')})},
    prompt: `你是一位专业的中文SEO内容策略师。请根据用户提供的主关键词，生成5个与之高度相关的中文关键词。

主关键词: {{{mainKeyword}}}`,
});


const generateChineseArticleFlow = ai.defineFlow(
  {
    name: 'generateChineseArticleFlow',
    inputSchema: GenerateChineseArticleInputSchema,
    outputSchema: GenerateChineseArticleOutputSchema,
  },
  async input => {
    const titleResult = await generateTitlePrompt(input);
    const title = titleResult.output?.title || '';

    const subKeywordsResult = await generateSubKeywordsPrompt({ mainKeyword: input.mainKeyword });
    const subKeywords = subKeywordsResult.output?.subKeywords || [];

    return {
      title: title,
      subKeywords: subKeywords,
    };
  }
);
