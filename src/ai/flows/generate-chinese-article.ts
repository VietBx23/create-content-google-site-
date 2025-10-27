'use server';

/**
 * @fileOverview This file defines a Genkit flow for generating Chinese articles based on a main keyword and a URL.
 *
 * - generateChineseArticle - A function that takes a main keyword and a URL, generates related keywords, creates a title,
 *   and generates a Chinese article with the URL embedded.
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
  title: z.string().describe('The generated title of the article.'),
  content: z.string().describe('The generated content of the article.'),
});

export type GenerateChineseArticleOutput = z.infer<typeof GenerateChineseArticleOutputSchema>;

export async function generateChineseArticle(input: GenerateChineseArticleInput): Promise<GenerateChineseArticleOutput> {
  return generateChineseArticleFlow(input);
}

const generateKeywordsPrompt = ai.definePrompt({
  name: 'generateKeywordsPrompt',
  input: {schema: GenerateChineseArticleInputSchema},
  output: {schema: z.object({keywords: z.array(z.string()).describe('An array of 3-4 related Chinese keywords.')})},
  prompt: `你是一个中文SEO专家。根据用户提供的主关键词，生成3-4个相关的中文关键词，用于组成标题。

主关键词: {{{mainKeyword}}}`, 
});

const generateTitlePrompt = ai.definePrompt({
  name: 'generateTitlePrompt',
  input: {schema: z.object({
    mainKeyword: z.string(),
    keywords: z.array(z.string()),
  })},
  output: {schema: z.object({title: z.string().describe('The generated title of the article.')})},
  prompt: `你是一个中文标题生成专家。结合用户提供的主关键词和相关关键词，生成一个吸引人的中文标题。

主关键词: {{{mainKeyword}}}
相关关键词: {{#each keywords}}{{{this}}} {{/each}}`,
});

const generateContentPrompt = ai.definePrompt({
  name: 'generateContentPrompt',
  input: {schema: z.object({
    title: z.string(),
    url: z.string(),
  })},
  output: {schema: z.object({content: z.string().describe('The generated content of the article with the URL embedded.')})},
  prompt: `你是一个中文文章生成专家。根据用户提供的标题，生成一篇相关的中文文章，并在文章的适当位置插入用户提供的URL地址。

标题: {{{title}}}
URL: {{{url}}}`,
});

const generateChineseArticleFlow = ai.defineFlow(
  {
    name: 'generateChineseArticleFlow',
    inputSchema: GenerateChineseArticleInputSchema,
    outputSchema: GenerateChineseArticleOutputSchema,
  },
  async input => {
    const keywordsResult = await generateKeywordsPrompt(input);
    const keywords = keywordsResult.output?.keywords || [];

    const titleResult = await generateTitlePrompt({
      mainKeyword: input.mainKeyword,
      keywords: keywords,
    });
    const title = titleResult.output?.title || '';

    const contentResult = await generateContentPrompt({
      title: title,
      url: input.url,
    });
    const content = contentResult.output?.content || '';

    return {
      title: title,
      content: content,
    };
  }
);
