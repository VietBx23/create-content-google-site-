'use client';

import { useEffect, useRef } from 'react';
import { useFormState, useFormStatus } from 'react-dom';
import { Clipboard, Link as LinkIcon, Loader2, KeyRound, Wand2, Check, Copy, Search, Tag } from 'lucide-react';
import { createArticleAction, type FormState } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import React from 'react';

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

function CopyInput({ label, value }: { label: string, value: string }) {
    const [copied, setCopied] = React.useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const handleCopy = () => {
        if (!navigator.clipboard || !value) return;
        navigator.clipboard.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="space-y-2">
            <Label className="font-semibold text-base">{label}</Label>
            <div className="flex items-center gap-2">
                <Input
                    ref={inputRef}
                    readOnly
                    value={value}
                    className="flex-1 bg-muted border-none text-sm"
                />
                <Button variant="ghost" size="icon" onClick={handleCopy} aria-label={`复制 ${label}`}>
                    {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                </Button>
            </div>
        </div>
    );
}

const ResultSkeleton = () => (
    <div className="space-y-6">
        <div className="space-y-2">
            <div className="h-6 w-1/4 bg-muted rounded animate-pulse"></div>
            <div className="h-10 w-full bg-muted rounded animate-pulse"></div>
        </div>
        <div className="space-y-2">
            <div className="h-6 w-1/3 bg-muted rounded animate-pulse"></div>
            <div className="h-10 w-full bg-muted rounded animate-pulse"></div>
        </div>
        <div className="space-y-2">
            <div className="h-6 w-1/2 bg-muted rounded animate-pulse"></div>
            <div className="h-10 w-full bg-muted rounded animate-pulse"></div>
        </div>
    </div>
);


export default function ArticleGenerator() {
  const initialState: FormState = null;
  const [state, formAction] = useFormState(createArticleAction, initialState);
  const { toast } = useToast();
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (state?.status === 'success' && state.message) {
      toast({
        title: '成功',
        description: state.message,
      });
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

  const subKeywordsString = state?.data?.subKeywords.join(', ') || '';
  const bingSearchUrl = state?.data?.subKeywords && state.data.subKeywords.length > 0
    ? `https://www.bing.com/search?q=${encodeURIComponent(state.data.subKeywords.join(' '))}`
    : '';

  return (
    <div className="space-y-12">
      <Card className="w-full shadow-lg border-t-4 border-primary">
        <CardHeader>
          <CardTitle className="font-headline text-2xl">
            生成您的内容
          </CardTitle>
            <CardDescription>
            填写下方信息，AI 将为您创作独特的标题和关键词。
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
            <Card className="w-full shadow-lg animate-in fade-in-50 duration-500">
                <CardHeader>
                    <CardTitle className="font-headline text-2xl">生成结果</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                   {pending ? (
                       <ResultSkeleton />
                   ) : hasData && (
                       <>
                           <CopyInput label="coppy tiêu đề" value={state.data!.title} />
                           <CopyInput label="coppy 5 từ khóa" value={subKeywordsString} />
                           <CopyInput label="coppy url bing" value={bingSearchUrl} />
                       </>
                   )}
                </CardContent>
            </Card>
        </div>
      )}
    </div>
  );
}
