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
  keywords: z.array(z.string()).describe('The generated keywords.'),
});

export type GenerateChineseArticleOutput = z.infer<typeof GenerateChineseArticleOutputSchema>;

export async function generateChineseArticle(input: GenerateChineseArticleInput): Promise<GenerateChineseArticleOutput> {
  return generateChineseArticleFlow(input);
}

const generateKeywordsPrompt = ai.definePrompt({
  name: 'generateKeywordsPrompt',
  input: {schema: GenerateChineseArticleInputSchema},
  output: {schema: z.object({keywords: z.array(z.string()).describe('An array of exactly 4 related Chinese keywords.')})},
  prompt: `你是一位专业的中文SEO内容策略师。请根据用户提供的主关键词，生成4个与之高度相关的中文长尾关键词。

主关键词: {{{mainKeyword}}}`, 
});

const generateTitlePrompt = ai.definePrompt({
  name: 'generateTitlePrompt',
  input: {schema: z.object({
    mainKeyword: z.string(),
    url: z.string(),
    keywords: z.array(z.string()),
  })},
  output: {schema: z.object({title: z.string().describe('The generated title of the article.')})},
  prompt: `你是一位专业的中文标题创作专家。请根据以下格式创建标题： [主关键词]【网址：[URL]】[关键词1]-[关键词2]-[关键词3]-[关键词4]

主关键词: {{{mainKeyword}}}
URL: {{{url}}}
相关关键词: {{{keywords}}}

请严格按照格式生成标题，不要添加任何额外的文字或解释。`,
});

const generateContentPrompt = ai.definePrompt({
  name: 'generateContentPrompt',
  input: {schema: z.object({
    title: z.string(),
    mainKeyword: z.string(),
    keywords: z.array(z.string()),
    url: z.string(),
  })},
  output: {schema: z.object({content: z.string().describe('The generated content of the article with the URL embedded.')})},
  prompt: `你是一位专业的中文内容创作者和博彩行业专家。请根据用户提供的文章标题，撰写一篇结构清晰、内容详实、文笔流畅的中文文章。

文章必须包含以下几个部分：
1.  **引言**: 简洁地介绍文章主题，并提出核心观点或问题。
2.  **主体段落**: 分点详细阐述，提供背景信息、分析、数据或案例。如果适用，请介绍平台的历史、授权、服务范围和可靠性。段落之间要有换行。
3.  **结论**: 总结全文，重申核心观点，并可以给出建议或展望。

**强制要求**:
*   文章风格应专业、客观、具有说服力。
*   **文章内容需要简洁明了，突出重点。避免冗长和不必要的细节。**
*   文章内容必须与标题高度相关，逻辑连贯。
*   **必须在文章中自然地包含主关键词 ({{{mainKeyword}}}) 和所有相关关键词 ({{#each keywords}}{{{this}}}{{#unless @last}}, {{/unless}}{{/each}})。**
*   **在文章主体的一个合适且自然的位置，无缝地插入用户提供的URL地址 ({{{url}}})。不要在文章开头或结尾添加URL。**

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
      url: input.url,
    });
    const title = titleResult.output?.title || '';

    const contentResult = await generateContentPrompt({
      title: title,
      mainKeyword: input.mainKeyword,
      keywords: keywords,
      url: input.url,
    });
    const content = contentResult.output?.content || '';

    return {
      title: title,
      content: content,
      keywords: keywords,
    };
  }
);
