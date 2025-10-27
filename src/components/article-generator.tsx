
'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useActionState } from 'react';
import { Clipboard, Link as LinkIcon, Loader2, KeyRound, Wand2, Check, Copy, Search, Tag, ExternalLink } from 'lucide-react';
import { createArticleAction, type FormState, type ProcessedArticle } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';

function SubmitButton({ pending }: { pending: boolean }) {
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

function CopyButton({ textToCopy, label, icon: Icon = Copy }: { textToCopy: string; label: string; icon?: React.ElementType }) {
    const [copied, setCopied] = useState(false);
    const {toast} = useToast();

    const handleCopy = () => {
        if (!navigator.clipboard) {
            toast({ variant: 'destructive', title: '错误', description: '您的浏览器不支持剪贴板 API。'});
            return;
        };
        navigator.clipboard.writeText(textToCopy).then(() => {
            setCopied(true);
            toast({title: '成功', description: `${label}已复制！`});
            setTimeout(() => setCopied(false), 2000);
        }).catch(err => {
            toast({ variant: 'destructive', title: '错误', description: `无法复制 ${label}。`});
        });
    };

    return (
        <Button variant="outline" size="sm" onClick={handleCopy} aria-label={`复制 ${label}`}>
            {copied ? <Check className="h-4 w-4 text-green-500" /> : <Icon className="h-4 w-4" />}
            <span className="ml-2 hidden sm:inline">{`复制${label}`}</span>
        </Button>
    );
}

function CopyHtmlButton({ htmlContent, textContent, url, label }: { htmlContent: string; textContent: string; url: string; label: string }) {
    const [copied, setCopied] = useState(false);
    const {toast} = useToast();

    const handleCopy = async () => {
        if (!navigator.clipboard || !navigator.clipboard.write) {
            toast({ variant: 'destructive', title: '错误', description: '您的浏览器不支持高级剪贴板 API。'});
            try {
                await navigator.clipboard.writeText(textContent);
                toast({title: '成功', description: `${label}（纯文本）已复制！`});
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
            } catch (err) {
                toast({ variant: 'destructive', title: '错误', description: `无法以文本形式复制 ${label}。`});
            }
            return;
        }

        try {
            const htmlBlob = new Blob([`<a href="${url}" target="_blank" rel="noopener noreferrer">${htmlContent}</a>`], { type: 'text/html' });
            const textBlob = new Blob([textContent], { type: 'text/plain' });
            
            if (typeof ClipboardItem === 'undefined') {
                 await navigator.clipboard.writeText(textContent);
                 toast({title: '成功', description: `${label}（纯文本）已复制！`});
            } else {
                const clipboardItem = new ClipboardItem({
                    'text/html': htmlBlob,
                    'text/plain': textBlob,
                });
                await navigator.clipboard.write([clipboardItem]);
                toast({title: '成功', description: `${label}（HTML）已复制！`});
            }
            
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch (error) {
            console.error('Copy HTML failed', error);
            try {
                await navigator.clipboard.writeText(textContent);
                toast({title: '成功（备用）', description: `${label}（纯文本）已复制。`});
            } catch (textErr) {
                 toast({ variant: 'destructive', title: '错误', description: `无法以 HTML 或文本形式复制 ${label}。`});
            }
        }
    };

    return (
        <Button variant="outline" size="sm" onClick={handleCopy}>
             {copied ? <Check className="h-4 w-4 text-green-500" /> : <Clipboard className="h-4 w-4" />}
            <span className="ml-2 hidden sm:inline">{`复制${label}`}</span>
        </Button>
    );
}


const ResultSkeleton = () => (
    <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
             <div key={i} className="flex items-center gap-2 p-2 border rounded-md">
                <div className="h-8 w-8 bg-muted rounded-full animate-pulse"></div>
                <div className="h-8 flex-1 bg-muted rounded-md animate-pulse"></div>
                <div className="h-8 flex-1 bg-muted rounded-md animate-pulse"></div>
                <div className="h-8 flex-1 bg-muted rounded-md animate-pulse"></div>
            </div>
        ))}
    </div>
);


function ResultItem({ item, index, url }: { item: ProcessedArticle; index: number; url: string }) {
    const subKeywordsString = item.output.subKeywords.join(', ');
    const bingSearchUrl = `https://www.bing.com/search?q=${encodeURIComponent(item.output.subKeywords.join(' '))}`;

    let fullUrl = url;
    if (!fullUrl.startsWith('http://') && !fullUrl.startsWith('https://')) {
        fullUrl = 'https://' + url;
    }

    return (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2 border rounded-md bg-background">
            <div className="flex items-center justify-center h-8 w-8 flex-shrink-0 rounded-full bg-primary text-primary-foreground font-bold text-lg mb-2 sm:mb-0">
                {index + 1}
            </div>
            <div className="flex-1 min-w-0 p-2 border rounded-md bg-muted text-sm truncate" title={item.output.title}>
                 <a href={fullUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">
                    {item.output.title}
                 </a>
            </div>
            <div className="flex items-center justify-end gap-2 flex-wrap">
                <CopyHtmlButton htmlContent={item.output.title} textContent={item.output.title} url={fullUrl} label="标题"/>
                <CopyButton textToCopy={subKeywordsString} label="子关键词" icon={Tag}/>
                <CopyButton textToCopy={bingSearchUrl} label="必应网址" icon={Search}/>
            </div>
        </div>
    );
}

export default function ArticleGenerator() {
  const initialState: FormState = null;
  const [state, formAction, isPending] = useActionState(createArticleAction, initialState);
  const { toast } = useToast();
  const resultRef = useRef<HTMLDivElement>(null);
  const [submittedUrl, setSubmittedUrl] = useState('');

  const handleFormAction = (formData: FormData) => {
    const url = formData.get('url') as string || '';
    setSubmittedUrl(url);
    formAction(formData);
  };
  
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

  const hasData = state?.status === 'success' && state.data && state.data.length > 0;
  const showResultBlock = isPending || hasData;

  return (
    <div className="space-y-12">
      <Card className="w-full shadow-lg border-t-4 border-primary">
        <CardHeader>
          <CardTitle className="font-headline text-2xl">
            批量内容生成
          </CardTitle>
            <CardDescription>
            输入主关键词列表（每行一个）和URL。AI将为每个条目生成标题和相关关键词。
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={handleFormAction} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="mainKeywords" className="text-base">
                <KeyRound className="inline-block mr-2 h-4 w-4" />
                主关键词列表（每行一个）
              </Label>
              <Textarea
                id="mainKeywords"
                name="mainKeywords"
                placeholder="例如:&#10;在线博彩公司&#10;正规赌博平台"
                required
                className="text-base min-h-[120px]"
                aria-describedby="mainKeywords-error"
                aria-invalid={!!state?.errors?.mainKeywords}
              />
                {state?.errors?.mainKeywords && <p id="mainKeywords-error" className="text-sm text-destructive">{state.errors.mainKeywords[0]}</p>}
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
                placeholder="例如: 191.run"
                required
                className="text-base"
                aria-describedby="url-error"
                aria-invalid={!!state?.errors?.url}
              />
              {state?.errors?.url && <p id="url-error" className="text-sm text-destructive">{state.errors.url[0]}</p>}
            </div>
            <SubmitButton pending={isPending}/>
          </form>
        </CardContent>
      </Card>

      {showResultBlock && (
        <div ref={resultRef}>
            <Card className="w-full shadow-lg animate-in fade-in-50 duration-500">
                <CardHeader>
                    <CardTitle className="font-headline text-2xl">结果</CardTitle>
                </CardHeader>
                <CardContent>
                   {isPending ? (
                       <ResultSkeleton />
                   ) : hasData && (
                       <div className="space-y-4">
                           {state.data.map((item, index) => (
                               <ResultItem key={item.originalKeyword} item={item} index={index} url={submittedUrl} />
                           ))}
                       </div>
                   )}
                </CardContent>
            </Card>
        </div>
      )}
    </div>
  );
}
