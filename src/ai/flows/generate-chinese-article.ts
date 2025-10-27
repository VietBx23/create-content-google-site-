'use server';

/**
 * @fileOverview This file defines a Genkit flow for generating a Chinese title and related keywords based on a main keyword and a URL.
 *
 * - generateChineseArticle - A function that takes a main keyword and a URL, generates a main title and 3 sub-keywords.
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
  subKeywords: z.array(z.string()).describe('The 3 generated sub-keywords.'),
});

export type GenerateChineseArticleOutput = z.infer<typeof GenerateChineseArticleOutputSchema>;

export async function generateChineseArticle(input: GenerateChineseArticleInput): Promise<GenerateChineseArticleOutput> {
  return generateChineseArticleFlow(input);
}

const generateTitlePrompt = ai.definePrompt({
  name: 'generateTitlePrompt',
  input: {schema: GenerateChineseArticleInputSchema},
  output: {schema: z.object({title: z.string().describe('The generated title.')})},
  prompt: `你是一位专业的中文标题创作专家。请根据以下格式创建标题： [主关键词]【网址：[URL]】[一句话描述]

主关键词: {{{mainKeyword}}}
URL: {{{url}}}

请严格按照格式生成标题，其中 "一句话描述" 是对主关键词的简短、吸引人的描述。不要添加任何额外的文字或解释。`,
});

const generateSubKeywordsPrompt = ai.definePrompt({
    name: 'generateSubKeywordsPrompt',
    input: {schema: z.object({mainKeyword: z.string()})},
    output: {schema: z.object({subKeywords: z.array(z.string()).describe('An array of exactly 3 related Chinese keywords.')})},
    prompt: `你是一位专业的中文SEO内容策略师。请根据用户提供的主关键词，生成3个与之高度相关的中文关键词。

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
