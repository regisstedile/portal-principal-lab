// src/components/music-generator/share-modal.tsx
'use client';

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { 
  Copy, 
  Link, 
  Share2, 
  Check, 
  Download, 
  MessageCircle,
  Heart,
  ExternalLink
} from 'lucide-react';
import { ShareService, ShareableTrack } from '@/lib/services/share-service';
import { toast } from 'sonner';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  track: ShareableTrack | null;
}

export function ShareModal({ isOpen, onClose, track }: ShareModalProps) {
  const [shareLink, setShareLink] = useState('');
  const [copied, setCopied] = useState(false);
  const [textFormat, setTextFormat] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    if (track) {
      generateShareData();
    }
  }, [track]);

  const generateShareData = async () => {
    if (!track) return;

    setIsGenerating(true);
    try {
      const link = await ShareService.generateShareLink(track);
      setShareLink(link);
      setTextFormat(ShareService.getTextFormat(track));
    } catch (error) {
      console.error('Error generating share data:', error);
      toast.error('Erro ao gerar link de compartilhamento');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyLink = async () => {
    if (shareLink) {
      const success = await ShareService.copyShareLink(shareLink);
      if (success) {
        setCopied(true);
        toast.success('Link copiado para a área de transferência!');
        setTimeout(() => setCopied(false), 2000);
      } else {
        toast.error('Erro ao copiar o link');
      }
    }
  };

  const handleSocialShare = async () => {
    if (track) {
      const success = await ShareService.handleSocialShare(track);
      if (success) {
        toast.success('Compartilhamento iniciado!');
      } else {
        // Fallback to copying the link if social share fails
        handleCopyLink();
      }
    }
  };

  const handleDownloadText = () => {
    if (textFormat) {
      const blob = new Blob([textFormat], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${track?.name || 'track'}-info.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md bg-gray-900 border-gray-700 max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Share2 className="w-5 h-5" />
            Compartilhar Faixa
          </DialogTitle>
        </DialogHeader>

        {track && (
          <div className="space-y-4">
            {/* Track Info Preview */}
            <Card className="bg-gray-800 border-gray-700">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold text-white">{track.name}</h3>
                    <div className="flex flex-wrap gap-2 mt-2">
                      <Badge variant="secondary">{track.genre}</Badge>
                      <Badge variant="secondary">{track.vibe}</Badge>
                      <Badge variant="secondary">{track.bpm}</Badge>
                      <Badge variant="secondary">{track.duration}s</Badge>
                    </div>
                  </div>
                  <div className="text-sm text-gray-400">
                    {new Date(track.timestamp).toLocaleDateString('pt-BR')}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Share Options */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-medium text-gray-300">Link de Compartilhamento</h4>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleSocialShare}
                  className="border-lime-400 text-lime-400 hover:bg-lime-400/10"
                >
                  <Share2 className="w-4 h-4 mr-1" />
                  Compartilhar
                </Button>
              </div>

              <div className="flex gap-2">
                <Input
                  value={shareLink}
                  readOnly
                  placeholder={isGenerating ? 'Gerando...' : 'Link de compartilhamento'}
                  className="bg-gray-800 border-gray-700 text-white"
                />
                <Button
                  size="sm"
                  onClick={handleCopyLink}
                  disabled={!shareLink || isGenerating}
                  className="bg-lime-400 text-black hover:bg-lime-500"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </Button>
              </div>

              <div className="text-xs text-gray-500 mt-1">
                Este link permite que outros ouçam e baixem esta faixa
              </div>
            </div>

            {/* Text Format */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-medium text-gray-300">Informações em Texto</h4>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleDownloadText}
                  className="border-gray-600 text-gray-300 hover:bg-gray-700"
                >
                  <Download className="w-4 h-4 mr-1" />
                  Baixar
                </Button>
              </div>
              
              <Textarea
                value={textFormat}
                readOnly
                rows={6}
                className="bg-gray-800 border-gray-700 text-gray-300 font-mono text-sm"
              />
            </div>

            {/* Social Actions Preview */}
            <div className="pt-4 border-t border-gray-800">
              <h4 className="font-medium text-gray-300 mb-3">Ações Sociais (Simuladas)</h4>
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 border-gray-700 text-gray-300 hover:bg-gray-800"
                >
                  <Heart className="w-4 h-4 mr-2" />
                  Curtir
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 border-gray-700 text-gray-300 hover:bg-gray-800"
                >
                  <MessageCircle className="w-4 h-4 mr-2" />
                  Comentar
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 border-gray-700 text-gray-300 hover:bg-gray-800"
                >
                  <ExternalLink className="w-4 h-4 mr-2" />
                  Abrir
                </Button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}