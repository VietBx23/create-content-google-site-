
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
  prompt: `你是一位专业的中文内容营销专家和SEO大师。请根据以下格式和要求，为给定的“主关键词”和“URL”创作一段极具吸引力且内容详实的描述性标题。

格式：[主关键词]【网址：[URL]】[详细描述]

要求：
- “主关键词” 和 “URL” 将由用户提供。
- “[详细描述]”部分必须是一篇流畅、详尽、专业、客观且信息丰富的中立段落，长度严格控制在250-300个中文字符之间。
- 这段描述需要深入探讨与主关键词相关的背景、核心优势、特色服务或独特价值，使其读起来像一个权威网站或知名品牌的官方简介。
- 描述内容必须具有说服力，能够激发读者的兴趣和信任。
- 避免使用夸张、主观或可能引发争议的词语。
- 整个输出结果应该是一个完整、无缝的字符串，严格遵循上述格式，不要添加任何额外的文字、标题、换行符或解释。

主关键词: {{{mainKeyword}}}
URL: {{{url}}}`,
    config: {
        safetySettings: [
          {
            category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
            threshold: 'BLOCK_MEDIUM_AND_ABOVE',
          },
        ]
    }
});

const generateSubKeywordsPrompt = ai.definePrompt({
    name: 'generateSubKeywordsPrompt',
    input: {schema: z.object({mainKeyword: z.string()})},
    output: {schema: z.object({subKeywords: z.array(z.string()).describe('An array of exactly 5 related, long-tail Chinese keywords.')})},
    prompt: `你是一位顶级的中文SEO内容策略师。根据用户提供的主关键词，请生成5个具有深度和商业价值的长尾关键词短语。

要求：
- 每个关键词都应该是一个有意义的短语，而不仅仅是单个词汇。
- 这些关键词需要高度相关，并能覆盖用户不同的搜索意图。
- 关键词之间要有逻辑关联，可以层层递进。

主关键词: {{{mainKeyword}}}`,
    config: {
        safetySettings: [
          {
            category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
            threshold: 'BLOCK_MEDIUM_AND_ABOVE',
          },
        ]
    }
});


const generateChineseArticleFlow = ai.defineFlow(
  {
    name: 'generateChineseArticleFlow',
    inputSchema: GenerateChineseArticleInputSchema,
    outputSchema: GenerateChineseArticleOutputSchema,
  },
  async input => {
    // We can run these prompts in parallel to save time
    const [titleResult, subKeywordsResult] = await Promise.all([
        generateTitlePrompt(input),
        generateSubKeywordsPrompt({ mainKeyword: input.mainKeyword })
    ]);
    
    const title = titleResult.output?.title || '';
    const subKeywords = subKeywordsResult.output?.subKeywords || [];

    return {
      title: title,
      subKeywords: subKeywords,
    };
  }
);

