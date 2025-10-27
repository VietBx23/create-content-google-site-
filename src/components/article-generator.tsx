'use client';

import { useEffect, useRef, useState } from 'react';
import { useFormState, useFormStatus } from 'react-dom';
import { Clipboard, Link as LinkIcon, Loader2, KeyRound, Wand2, Check, ChevronDown, ChevronUp, Copy, Search } from 'lucide-react';
import { createArticleAction, type FormState } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-full text-lg py-6">
      {pending ? (
        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
      ) : (
        <Wand2 className="mr-2 h-5 w-5" />
      )}
      立即生成
    </Button>
  );
}

function CopyButton({ textToCopy, label, className }: { textToCopy: string, label: string, className?: string }) {
    const [copied, setCopied] = useState(false);

    const handleCopy = (e: React.MouseEvent<HTMLButtonElement | HTMLAnchorElement>) => {
        e.stopPropagation();
        if (!navigator.clipboard) return;
        navigator.clipboard.writeText(textToCopy);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <Button variant="ghost" size="icon" onClick={handleCopy} aria-label={label} className={className}>
            {copied ? <Check className="h-4 w-4 text-green-500" /> : <Clipboard className="h-4 w-4" />}
            <span className="sr-only">{label}</span>
        </Button>
    );
}

export default function ArticleGenerator() {
  const initialState: FormState = null;
  const [state, formAction] = useFormState(createArticleAction, initialState);
  const { toast } = useToast();
  const resultRef = useRef<HTMLDivElement>(null);
  const [isContentVisible, setIsContentVisible] = useState(false);

  useEffect(() => {
    if (state?.status === 'success' && state.message) {
      toast({
        title: '成功',
        description: state.message,
      });
      setIsContentVisible(true); 
      resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (state?.status === 'error' && state.message) {
      toast({
        variant: 'destructive',
        title: '错误',
        description: state.message,
      });
    }
  }, [state, toast]);

  const { pending } = useFormStatus();
  const hasData = !!state?.data;
  const showResultBlock = pending || hasData;

  const rawContentForCopy = state?.data?.content
    .replace(/<br \/>/g, '\n') // Keep line breaks for plain text
    .replace(/<a href="[^"]*">([^<]+)<\/a>/g, '$1') // Replace link with its text
    .replace(/<[^>]*>?/gm, '') || ''; // Remove all other HTML tags
    
  const bingSearchUrl = state?.data?.title ? `https://www.bing.com/search?q=${encodeURIComponent(state.data.title)}` : '#';

  return (
    <div className="space-y-12">
      <Card className="w-full shadow-lg border-t-4 border-primary">
        <CardHeader>
          <CardTitle className="font-headline text-2xl">
            生成您的文章
          </CardTitle>
            <CardDescription>
            填写下方信息，AI 将为您创作一篇独特的文章。
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={formAction} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="mainKeyword" className="text-base">
                <KeyRound className="inline-block mr-2 h-4 w-4" />
                主关键词
              </Label>
              <Input
                id="mainKeyword"
                name="mainKeyword"
                type="text"
                placeholder="例如：在线博彩公司"
                required
                className="text-base"
                aria-describedby="mainKeyword-error"
                aria-invalid={!!state?.errors?.mainKeyword}
              />
                {state?.errors?.mainKeyword && <p id="mainKeyword-error" className="text-sm text-destructive">{state.errors.mainKeyword[0]}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="url" className="text-base">
                <LinkIcon className="inline-block mr-2 h-4 w-4" />
                目标URL
              </Label>
              <Input
                id="url"
                name="url"
                type="text"
                placeholder="例如：191.run"
                required
                className="text-base"
                aria-describedby="url-error"
                aria-invalid={!!state?.errors?.url}
              />
              {state?.errors?.url && <p id="url-error" className="text-sm text-destructive">{state.errors.url[0]}</p>}
            </div>
            <SubmitButton />
          </form>
        </CardContent>
      </Card>

      {showResultBlock && (
        <div ref={resultRef}>
            <Collapsible open={isContentVisible} onOpenChange={setIsContentVisible}>
            <Card className="w-full shadow-lg animate-in fade-in-50 duration-500">
                <CardHeader className="pb-4">
                    <div className="flex justify-between items-start gap-4">
                        <CardTitle className="font-headline text-3xl flex-1">{state?.data?.title || '正在生成标题...'}</CardTitle>
                        <div className="flex items-center gap-1">
                            {hasData && <CopyButton textToCopy={state.data!.title} label="复制标题" />}
                            <CollapsibleTrigger asChild>
                                <Button variant="ghost" size="icon" disabled={!hasData} aria-label="显示/隐藏内容">
                                    {isContentVisible ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                                    <span className="sr-only">显示/隐藏内容</span>
                                </Button>
                            </CollapsibleTrigger>
                        </div>
                    </div>
                </CardHeader>
                <CollapsibleContent>
                    <CardContent className="space-y-4 pt-2">
                        {pending ? (
                            <div className="space-y-3 pt-4">
                                <div className="h-4 bg-muted rounded w-full animate-pulse"></div>
                                <div className="h-4 bg-muted rounded w-5/6 animate-pulse"></div>
                                <div className="h-4 bg-muted rounded w-full animate-pulse"></div>
                                <div className="h-4 bg-muted rounded w-4/6 animate-pulse"></div>
                                <div className="h-4 bg-muted rounded w-full animate-pulse"></div>
                            </div>
                        ) : state?.data?.content && (
                            <>
                                <div className="flex flex-wrap gap-2 items-center justify-between">
                                  <div className="flex flex-wrap gap-2">
                                      {state.data.keywords?.map((keyword) => (
                                          <Badge key={keyword} variant="secondary">{keyword}</Badge>
                                      ))}
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <Link href={bingSearchUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline flex items-center gap-1">
                                        <Search className="mr-1 h-4 w-4"/>
                                        Bing
                                    </Link>
                                    <CopyButton textToCopy={rawContentForCopy} label="复制内容" />
                                  </div>
                                </div>
                                <div className="border-t border-dashed my-4"></div>
                                <div
                                    className="font-body text-lg leading-relaxed text-foreground prose prose-zinc dark:prose-invert max-w-none"
                                    dangerouslySetInnerHTML={{ __html: state.data.content.replace(/\n/g, '<br />') }}
                                />
                                {hasData && (
                                    <div className="border-t border-dashed pt-4 mt-4 text-sm text-muted-foreground flex flex-col gap-2">
                                        <div className="flex items-center gap-2">
                                            <Search className="h-4 w-4" />
                                            <span>Bing Search URL:</span>
                                        </div>
                                        <Input
                                            readOnly
                                            value={bingSearchUrl}
                                            className="bg-muted border-none text-xs"
                                        />
                                    </div>
                                )}
                            </>
                        )}
                    </CardContent>
                </CollapsibleContent>
            </Card>
            </Collapsible>
        </div>
      )}
    </div>
  );
}
