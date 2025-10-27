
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

function CopyButton({ textToCopy, label = 'Copy' }: { textToCopy: string, label?: string }) {
    const [copied, setCopied] = useState(false);
    const {toast} = useToast();

    const handleCopy = () => {
        if (!navigator.clipboard) {
            toast({ variant: 'destructive', title: 'Lỗi', description: 'Trình duyệt của bạn không hỗ trợ API clipboard.'});
            return;
        };
        navigator.clipboard.writeText(textToCopy).then(() => {
            setCopied(true);
            toast({title: 'Thành công', description: 'Đã sao chép vào clipboard!'});
            setTimeout(() => setCopied(false), 2000);
        }).catch(err => {
            toast({ variant: 'destructive', title: 'Lỗi', description: 'Không thể ghi vào clipboard.'});
        });
    };

    return (
        <Button variant="outline" size="sm" onClick={handleCopy} aria-label={label}>
            {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
            <span className="ml-2">{label}</span>
        </Button>
    );
}

function CopyHtmlButton({ htmlContent, textContent, url }: { htmlContent: string; textContent: string; url: string }) {
    const [copied, setCopied] = useState(false);
    const {toast} = useToast();

    const handleCopy = async () => {
        if (!navigator.clipboard || !navigator.clipboard.write) {
            toast({ variant: 'destructive', title: 'Lỗi', description: 'Trình duyệt của bạn không hỗ trợ API clipboard nâng cao.'});
            // Fallback to copying plain text if advanced API is not supported.
             try {
                await navigator.clipboard.writeText(textContent);
                toast({title: 'Thành công', description: 'Đã sao chép tiêu đề (văn bản thuần túy)!'});
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
            } catch (err) {
                toast({ variant: 'destructive', title: 'Lỗi', description: 'Không thể sao chép dưới dạng văn bản.'});
            }
            return;
        }

        try {
            const htmlBlob = new Blob([`<a href="${url}" target="_blank">${htmlContent}</a>`], { type: 'text/html' });
            const textBlob = new Blob([textContent], { type: 'text/plain' });
            
            // The ClipboardItem interface is not available in all browsers, so we need a fallback.
            if (typeof ClipboardItem === 'undefined') {
                 await navigator.clipboard.writeText(textContent);
                 toast({title: 'Thành công', description: 'Đã sao chép tiêu đề (văn bản thuần túy)!'});
            } else {
                const clipboardItem = new ClipboardItem({
                    'text/html': htmlBlob,
                    'text/plain': textBlob,
                });
                await navigator.clipboard.write([clipboardItem]);
                toast({title: 'Thành công', description: 'Đã sao chép tiêu đề HTML!'});
            }
            
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch (error) {
            console.error('Copy HTML failed', error);
            try { // Fallback to plain text on error
                await navigator.clipboard.writeText(textContent);
                toast({title: 'Thành công (dự phòng)', description: 'Đã sao chép tiêu đề (văn bản thuần túy).'});
            } catch (textErr) {
                 toast({ variant: 'destructive', title: 'Lỗi', description: 'Không thể sao chép dưới dạng HTML hoặc văn bản.'});
            }
        }
    };

    return (
        <Button variant="outline" size="sm" onClick={handleCopy}>
             {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
            <span className="ml-2">Copy Title (HTML)</span>
        </Button>
    );
}


const ResultSkeleton = () => (
    <div className="space-y-6">
        {[...Array(3)].map((_, i) => (
            <React.Fragment key={i}>
                <div className="space-y-4">
                    <div className="h-6 w-1/4 bg-muted rounded animate-pulse"></div>
                    <div className="h-10 w-full bg-muted rounded animate-pulse"></div>
                     <div className="h-8 w-1/3 bg-muted rounded animate-pulse"></div>
                </div>
                {i < 2 && <Separator/>}
            </React.Fragment>
        ))}
    </div>
);


function ResultItem({ item, url }: { item: ProcessedArticle; url: string }) {
    const subKeywordsString = item.output.subKeywords.join(', ');
    const bingSearchUrl = `https://www.bing.com/search?q=${encodeURIComponent(item.output.subKeywords.join(' '))}`;

    let fullUrl = url;
    if (!fullUrl.startsWith('http://') && !fullUrl.startsWith('https://')) {
        fullUrl = 'https://' + url;
    }

    return (
        <div className="space-y-4">
            <div className="space-y-2">
                <Label className="font-semibold text-base">Tiêu đề</Label>
                 <a href={fullUrl} target="_blank" rel="noopener noreferrer" className="block p-4 border rounded-md bg-muted text-foreground hover:bg-muted/80 transition-colors" title={item.output.title}>
                    {item.output.title}
                 </a>
                <CopyHtmlButton htmlContent={item.output.title} textContent={item.output.title} url={fullUrl} />
            </div>

            <div className="space-y-2">
                <Label className="font-semibold text-base">5 từ khóa phụ</Label>
                <p className="p-4 border rounded-md bg-muted text-sm">{subKeywordsString}</p>
                <CopyButton textToCopy={subKeywordsString} label="Copy 5 từ khóa phụ" />
            </div>

            <div className="space-y-2">
                <Label className="font-semibold text-base">URL tìm kiếm Bing</Label>
                <div className="flex items-center gap-2">
                     <a href={bingSearchUrl} target="_blank" rel="noopener noreferrer" className="p-4 border rounded-md bg-muted text-sm text-blue-600 hover:underline flex-1 truncate">
                        {bingSearchUrl}
                     </a>
                    <CopyButton textToCopy={bingSearchUrl} label="Copy URL Bing"/>
                </div>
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
        title: 'Thành công',
        description: state.message,
      });
      resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (state?.status === 'error' && state.message) {
      toast({
        variant: 'destructive',
        title: 'Lỗi',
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
            Tạo nội dung hàng loạt
          </CardTitle>
            <CardDescription>
            Nhập danh sách từ khóa chính (mỗi từ một dòng) và URL. AI sẽ tạo ra tiêu đề và các từ khóa liên quan cho mỗi mục.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={handleFormAction} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="mainKeywords" className="text-base">
                <KeyRound className="inline-block mr-2 h-4 w-4" />
                Danh sách từ khóa chính (mỗi từ một dòng)
              </Label>
              <Textarea
                id="mainKeywords"
                name="mainKeywords"
                placeholder="Ví dụ:&#10;在线博彩公司&#10;正规赌博平台"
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
                URL mục tiêu
              </Label>
              <Input
                id="url"
                name="url"
                type="text"
                placeholder="ví dụ: 191.run"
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
                    <CardTitle className="font-headline text-2xl">Kết quả</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                   {isPending ? (
                       <ResultSkeleton />
                   ) : hasData && (
                       <div className="space-y-8">
                           {state.data.map((item, index) => (
                               <React.Fragment key={item.originalKeyword}>
                                   <div className="flex gap-4">
                                       <div className="flex items-center justify-center h-8 w-8 rounded-full bg-primary text-primary-foreground font-bold text-lg">{index + 1}</div>
                                       <div className="flex-1">
                                            <ResultItem item={item} url={submittedUrl} />
                                       </div>
                                   </div>
                                   {index < state.data.length - 1 && <Separator />}
                               </React.Fragment>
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

    