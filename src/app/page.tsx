
import ArticleGenerator from '@/components/article-generator';
import { BotMessageSquare } from 'lucide-react';

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-start p-4 py-12 sm:p-12 md:px-24 md:py-16">
      <div className="w-full max-w-3xl space-y-8">
        <header className="text-center space-y-4">
          <div className="inline-flex items-center justify-center rounded-full bg-primary/10 p-4">
              <BotMessageSquare className="h-10 w-10 text-primary" />
          </div>
          <h1 className="font-headline text-4xl md:text-5xl font-bold tracking-tight text-foreground">
            中文文章生成器
          </h1>
          <p className="text-lg text-muted-foreground max-w-xl mx-auto">
            输入一个核心主题和链接，我们的人工智能将为您创作一篇结构完整、内容丰富的中文文章。
          </p>
        </header>
        <ArticleGenerator />
      </div>
    </main>
  );
}
