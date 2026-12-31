import { useState, useRef, useEffect, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Upload, X, Image, Video, Music, FileIcon, CheckCircle2, Clock, CalendarIcon, Monitor, Smartphone, ListPlus } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import type { TablesUpdate } from '@/integrations/supabase/types';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { nomeDoArquivo, nomeFinalDoArquivo, nomeParaEnvio } from '@/lib/nomeUpload';
import { PreviaDeAudio } from '@/components/audio/PreviaDeAudio';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { Playlist, Media } from '@/types/models';
import SparkMD5 from 'spark-md5';
import { v4 as uuidv4 } from 'uuid';
import { uploadToR2WithProgress, uploadToR2 } from '@/lib/r2Upload';
import { r2Config, getCdnUrl, CDN_CACHE_HEADERS } from '@/lib/r2Client';
import { MAX_DURATION_SECONDS, clampDuration, formatTotalDuration } from '@/lib/playlistItems';
import { defaultDurationForFile, durationForUpload, formatDurationMs, playbackOf, probeFileDurationMs, probeVideoDurationMs, secondsForRealMs } from '@/lib/mediaDuration';

interface MediaUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUploadComplete: () => void;
  editMedia?: Media | null;
  /** Biblioteca de Mídias: recebe os ids das mídias criadas (mesmo upload/R2/thumbnail/duração) para vincular à pasta. */
  onUploadedIds?: (ids: string[]) => Promise<void> | void;
  /** Esconde "Adicionar à Playlist" (ex.: envio para a Biblioteca). */
  semPlaylist?: boolean;
  /** Título do diálogo (padrão: o atual). */
  titulo?: string;
  /** F-157: envio SÓ de áudio (galeria e Rádio Comércio): sem empresa, segmento, proporção nem agendamento; só aceita áudio. */
  somenteAudio?: boolean;
}

interface UploadFile {
  file: File;
  progress: number;
  status: 'pending' | 'uploading' | 'complete' | 'error';
  error?: string;
  thumbnailBlob?: Blob;
  thumbnailPreview?: string;
  /** Tempo da mídia (s): vídeo/áudio = duração real do arquivo; imagem = 10. Preenche "Tempo de Mídia". */
  durationSeconds?: number;
  /** Duração EXATA do vídeo/áudio (ms), gravada em media.duration_ms. */
  durationMs?: number | null;
}

const ACCEPTED_TYPES = {
  image: ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'],
  video: ['video/mp4', 'video/webm', 'video/ogg', 'video/quicktime'],
  audio: ['audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/wave', 'audio/ogg', 'audio/aac', 'audio/mp3', 'audio/mp4', 'audio/x-m4a'],
};

const SEGMENTS = [
  'Varejo',
  'Alimentação',
  'Saúde',
  'Educação',
  'Tecnologia',
  'Serviços',
  'Indústria',
  'Entretenimento',
  'Financeiro',
  'Imobiliário',
  'Automotivo',
  'Outros',
];

const getFileType = (mimeType: string): 'image' | 'video' | 'audio' | 'other' => {
  if (ACCEPTED_TYPES.image.includes(mimeType)) return 'image';
  if (ACCEPTED_TYPES.video.includes(mimeType)) return 'video';
  if (ACCEPTED_TYPES.audio.includes(mimeType)) return 'audio';
  return 'other';
};

const getFileIcon = (type: string) => {
  switch (type) {
    case 'image': return <Image className="h-8 w-8 text-primary" />;
    case 'video': return <Video className="h-8 w-8 text-accent" />;
    case 'audio': return <Music className="h-8 w-8 text-success" />;
    default: return <FileIcon className="h-8 w-8 text-muted-foreground" />;
  }
};

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const generateVideoThumbnail = (file: File): Promise<Blob | null> => {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;

    // Use onloadedmetadata to ensure duration is available
    video.onloadedmetadata = () => {
      // Seek to 1.5s or 10% of duration if shorter
      const seekTime = Math.min(1.5, (video.duration || 0) * 0.1);
      video.currentTime = seekTime || 0.1; // Fallback to 0.1 if calc fails
    };

    video.onseeked = () => {
      try {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);

        canvas.toBlob((blob) => {
          resolve(blob);
        }, 'image/jpeg', 0.8);
      } catch (err) {
        console.warn('Canvas error:', err);
        resolve(null);
      } finally {
        URL.revokeObjectURL(video.src);
      }
    };

    video.onerror = () => {
      URL.revokeObjectURL(video.src);
      resolve(null);
    };

    video.src = URL.createObjectURL(file);
  });
};

const calculateFileMD5 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const blobSlice = File.prototype.slice || (File.prototype as any).mozSlice || (File.prototype as any).webkitSlice;
    const chunkSize = 2097152; // Read in chunks of 2MB
    const chunks = Math.ceil(file.size / chunkSize);
    let currentChunk = 0;
    const spark = new SparkMD5.ArrayBuffer();
    const fileReader = new FileReader();

    fileReader.onload = (e) => {
      spark.append(e.target?.result as ArrayBuffer);
      currentChunk++;

      if (currentChunk < chunks) {
        loadNext();
      } else {
        resolve(spark.end());
      }
    };

    fileReader.onerror = () => {
      reject('MD5 calculation failed');
    };

    const loadNext = () => {
      const start = currentChunk * chunkSize;
      const end = (start + chunkSize >= file.size) ? file.size : start + chunkSize;
      fileReader.readAsArrayBuffer(blobSlice.call(file, start, end));
    };

    loadNext();
  });
};



/** Limite do gestor de mídia (30 s + meio segundo de tolerância da leitura do arquivo). */
export const LIMITE_GESTOR_MS = 30_500;
/** Limite do anunciante (F-532: 30 s + meio segundo de tolerância). */
export const LIMITE_ANUNCIANTE_MS = 30_500;
/**
 * Limite de duração de vídeo/áudio; null = sem limite (OWNER/ADMIN e demais).
 * F-191: [limiteDaContaSegundos] (definido pelo dono/ADM na Visão das Contas) vale no lugar do limite do perfil.
 */
export const limiteDoPerfil = (perfil: string | null | undefined, limiteDaContaSegundos?: number | null): number | null => {
  const p = String(perfil ?? '').toUpperCase();
  if (p === 'OWNER') return null;
  if (limiteDaContaSegundos != null && limiteDaContaSegundos > 0) return limiteDaContaSegundos * 1000 + 500;
  if (p === 'GESTOR') return LIMITE_GESTOR_MS;
  if (p === 'ANUNCIANTE' || p === 'CLIENTE') return LIMITE_ANUNCIANTE_MS;
  return null;
};

export function MediaUploadDialog({ open, onOpenChange, onUploadComplete, editMedia, onUploadedIds, semPlaylist, titulo, somenteAudio = false }: MediaUploadDialogProps) {
  const { user, usuario } = useAuth();
  // F-111/F-114/F-532: anunciante e gestor de mídia até 30 s, OWNER/ADMIN sem limite (o banco também confere).
  const limiteGestorMs = limiteDoPerfil(
    usuario?.perfil?.nome || (usuario?.is_owner ? 'OWNER' : null),
    (usuario as { limite_video_segundos?: number | null } | null)?.limite_video_segundos,
  );
  const [files, setFiles] = useState<UploadFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isEditMode = !!editMedia;

  // Form fields
  const [mediaName, setMediaName] = useState('');
  // F-161: o nome vem sozinho do arquivo; só vira "do usuário" quando ele mexe no campo
  const [nomeAlterado, setNomeAlterado] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [segment, setSegment] = useState('');
  // Depois de uma tentativa de envio, os campos obrigatórios vazios ficam marcados (o aviso sozinho some em segundos).
  const [mostrarErros, setMostrarErros] = useState(false);
  const [mediaDuration, setMediaDuration] = useState(10);
  // Duração exata (ms) da mídia mostrada no campo "Tempo de Mídia" (null = imagem ou desconhecida)
  const [mediaRealMs, setMediaRealMs] = useState<number | null>(null);
  // A tabela media NAO tem coluna de duracao (a duracao e por item de playlist). Ao EDITAR uma midia, so propaga a
  // duracao para as playlists se o usuario realmente mexeu no campo; antes o valor padrao (10) sobrescrevia a duracao de
  // todos os itens dessa midia em todas as playlists a cada edicao de nome.
  const [durationTouched, setDurationTouched] = useState(false);
  const durationTouchedRef = useRef(false);
  durationTouchedRef.current = durationTouched;
  const [scheduledDate, setScheduledDate] = useState<Date>();
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [aspectRatio, setAspectRatio] = useState<'16x9' | '9x16'>('16x9');
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string>('none');
  // F-418: a mídia fica ligada ao cliente (anunciante) para o relatório de inserções chegar a ele.
  const podeEscolherCliente = !!usuario?.is_owner || ['OWNER', 'ADMIN', 'DONO_ADM'].includes(String(usuario?.perfil?.nome || '').toUpperCase());
  const [clienteId, setClienteId] = useState<string>('none');
  const [clientes, setClientes] = useState<Array<{ id: string; nome: string }>>([]);
  useEffect(() => {
    if (!open || !podeEscolherCliente) return;
    supabase.from('empresas').select('cliente_id, nome_fantasia, razao_social').not('cliente_id', 'is', null).is('deleted_at', null).limit(1000)
      .then(({ data }) => setClientes(((data ?? []) as Array<{ cliente_id: string; nome_fantasia: string | null; razao_social: string | null }>)
        .map((e) => ({ id: e.cliente_id, nome: e.nome_fantasia || e.razao_social || e.cliente_id }))
        .sort((x, y) => x.nome.localeCompare(y.nome, 'pt-BR'))), () => setClientes([]));
  }, [open, podeEscolherCliente]);

  // Pre-fill form when editing
  useEffect(() => {
    if (open && editMedia) {
      setMediaName(editMedia.name || '');
      setAspectRatio((editMedia.aspect_ratio as '16x9' | '9x16') || '16x9');
      setClienteId((editMedia as { cliente_id?: string | null }).cliente_id || 'none');
      setMediaDuration(10);
      setMediaRealMs(null);
      setDurationTouched(false);
      setFiles([]); // Clear any stale files
      // Mídia já existente (vídeo/áudio): mostra o tempo real dela no campo. Não conta como "alterado": editar o nome
      // não mexe na duração dos itens das playlists.
      if ((editMedia.file_type === 'video' || editMedia.file_type === 'audio') && editMedia.file_url) {
        const known = (editMedia as { duration_ms?: number | null }).duration_ms ?? null;
        (known ? Promise.resolve(known) : probeVideoDurationMs(editMedia.file_url)).then((ms) => {
          const seconds = secondsForRealMs(ms);
          if (seconds && !durationTouchedRef.current) {
            setMediaRealMs(ms);
            setMediaDuration(seconds);
          }
        });
      }
    } else if (open) {
      // Reset for new upload
      setMediaName('');
      setNomeAlterado(false);
      setMostrarErros(false);
      setAspectRatio('16x9');
      setMediaDuration(10);
      setMediaRealMs(null);
    }
  }, [open, editMedia]);

  useEffect(() => {
    if (open && user) {
      const fetchPlaylists = async () => {
        const { data } = await supabase
          .from('playlists')
          .select('*')
          .eq('is_active', true)
          .order('name');
        if (data) setPlaylists(data as Playlist[]);
      };
      fetchPlaylists();
    }
  }, [open, user]);

  const tiposAceitos = somenteAudio ? ACCEPTED_TYPES.audio : [...ACCEPTED_TYPES.image, ...ACCEPTED_TYPES.video, ...ACCEPTED_TYPES.audio];
  const acceptedMimeTypes = tiposAceitos.join(',');

  useEffect(() => {
    if (isEditMode || nomeAlterado) return;
    setMediaName(files[0] ? nomeDoArquivo(files[0].file.name) : '');
  }, [files, nomeAlterado, isEditMode]);

  const handleFileSelect = async (selectedFiles: FileList | null) => {
    if (!selectedFiles) return;

    const newFiles: UploadFile[] = Array.from(selectedFiles)
      .filter(file => {
        const isAccepted = tiposAceitos.includes(file.type);
        if (!isAccepted) {
          toast.error(somenteAudio ? `Aqui só é possível enviar áudio (MP3, WAV, AAC, OGG, M4A): ${file.name}` : `Tipo de arquivo não suportado: ${file.name}`);
        }
        return isAccepted;
      })
      .map(file => {
        const kind = getFileType(file.type);
        return {
          file,
          progress: 0,
          status: 'pending' as const,
          // Imagem não tem duração própria (10 s); vídeo/áudio são lidos logo abaixo.
          durationSeconds: kind === 'video' || kind === 'audio' ? undefined : defaultDurationForFile(kind, null),
        };
      });

    setFiles(prev => [...prev, ...newFiles]);

    // TODA mídia adicionada mostra o tempo dela em "Tempo de Mídia" (o campo acompanha a última mídia adicionada,
    // a menos que o usuário tenha digitado outro valor). Ao SUBSTITUIR o arquivo de uma mídia existente, o tempo novo
    // também vale para as playlists onde ela já está (o campo mostra exatamente o que será salvo).
    for (const newFile of newFiles) {
      const kind = getFileType(newFile.file.type);
      let seconds = defaultDurationForFile(kind, null);
      let realMs: number | null = null;
      if (kind === 'video' || kind === 'audio') {
        // Duração EXATA lida do arquivo (ms); o Tempo de Mídia é o segundo cheio para cima -> a tela toca o vídeo inteiro.
        realMs = await probeFileDurationMs(newFile.file);
        if (limiteGestorMs && realMs && realMs > limiteGestorMs) {
          toast.error(`${newFile.file.name}: ${Math.round(realMs / 1000)} segundos. O máximo para esta conta é ${Math.floor(limiteGestorMs / 1000)} segundos.`);
          setFiles(prev => prev.filter(f => f.file !== newFile.file));
          continue;
        }
        seconds = secondsForRealMs(realMs) ?? defaultDurationForFile(kind, null);
        setFiles(prev => prev.map(f => (f.file === newFile.file ? { ...f, durationSeconds: seconds, durationMs: realMs } : f)));
      }
      if (!durationTouchedRef.current) {
        setMediaDuration(seconds);
        setMediaRealMs(realMs);
        if (editMedia) setDurationTouched(true);
      }
    }

    // Generate thumbnails for videos
    for (const newFile of newFiles) {
      if (getFileType(newFile.file.type) === 'video') {
        try {
          const blob = await generateVideoThumbnail(newFile.file);
          if (blob) {
            const previewUrl = URL.createObjectURL(blob);
            setFiles(prev => prev.map(f =>
              f.file === newFile.file ? { ...f, thumbnailBlob: blob, thumbnailPreview: previewUrl } : f
            ));
          }
        } catch (err) {
          console.warn('Failed to generate thumbnail preview', err);
        }
      }
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFileSelect(e.dataTransfer.files);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleDurationChange = (value: string) => {
    const num = parseInt(value, 10);
    if (!isNaN(num) && num >= 1 && num <= MAX_DURATION_SECONDS) {
      setMediaDuration(num);
      setDurationTouched(true);
    }
  };

  const uploadFiles = async () => {
    if (!user) {
      toast.error('Você precisa estar logado para fazer upload');
      return;
    }

    if (!somenteAudio && (!companyName.trim() || !segment)) setMostrarErros(true);

    if (!somenteAudio && !companyName.trim()) {
      toast.error('Por favor, preencha o nome da empresa');
      return;
    }

    if (!somenteAudio && !segment) {
      toast.error('Por favor, selecione um seguimento');
      return;
    }

    if (!aspectRatio) {
      toast.error('Por favor, selecione a proporção de tela');
      return;
    }

    if (files.length === 0) {
      toast.error('Por favor, selecione pelo menos um arquivo');
      return;
    }

    setIsUploading(true);
    let currentSuccessCount = 0;
    let currentErrorCount = 0;
    const idsEnviados: string[] = [];

    for (let i = 0; i < files.length; i++) {
      const uploadFile = files[i];
      if (uploadFile.status !== 'pending') continue;

      // Update status to uploading
      setFiles(prev => prev.map((f, idx) =>
        idx === i ? { ...f, status: 'uploading' as const } : f
      ));

      try {
        // Calculate MD5 hash
        const fileHash = await calculateFileMD5(uploadFile.file);

        const isVideo = getFileType(uploadFile.file.type) === 'video';
        const fileExt = uploadFile.file.name.split('.').pop();
        const fileNameBase = `${uuidv4()}.${fileExt}`;
        // Se for vídeo, salva na pasta temp/ temporariamente
        const finalFileName = isVideo ? `temp/${fileNameBase}` : fileNameBase;


        // Upload to Cloudflare R2 via Presigned URL (Elite Flow: Browser -> R2 Direct)
        let publicUrl: string;
        let filePath: string;

        try {
          // Step 1: Request presigned URL from Edge Function
          const { data: presignedData, error: presignedError } = await supabase.functions.invoke('get-upload-url', {
            body: {
              fileName: finalFileName,
              contentType: uploadFile.file.type,
              userId: user.id,
            }
          });

          if (presignedError || !presignedData?.signedUrl) {
            throw new Error(presignedError?.message || 'Failed to get presigned URL');
          }

          // Step 2: Upload directly to R2 via XHR (real-time progress + bypasses Vercel)
          await new Promise<void>((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            xhr.open('PUT', presignedData.signedUrl, true);
            xhr.setRequestHeader('Content-Type', uploadFile.file.type);

            // Real-time progress tracking
            xhr.upload.onprogress = (event) => {
              if (event.lengthComputable) {
                const percent = Math.round((event.loaded / event.total) * 100);
                setFiles(prev => prev.map((f, idx) =>
                  idx === i ? { ...f, progress: percent } : f
                ));
              }
            };

            xhr.onload = () => {
              if (xhr.status >= 200 && xhr.status < 300) {
                resolve();
              } else {
                reject(new Error(`Direct upload failed: ${xhr.status}`));
              }
            };

            xhr.onerror = () => reject(new Error('Network error during upload'));
            xhr.ontimeout = () => reject(new Error('Upload timed out'));
            xhr.timeout = 600000; // 10 min timeout for large videos

            xhr.send(uploadFile.file);
          });

          publicUrl = presignedData.publicUrl;
          filePath = presignedData.filePath;
          console.log('[UPLOAD] Presigned URL upload successful:', filePath);

        } catch (presignedErr) {
          // A URL pré-assinada é o único fluxo suportado agora para uploads diretos R2.
          // Fallback para s3Client causava "t.getReader is not function" no browser SDK.
          console.error('[UPLOAD] Presigned URL or Direct XHR failed:', presignedErr);
          throw presignedErr;
        }

        // Nome do próprio arquivo (sem extensão); se a pessoa digitou outro, ele vale (vários: prefixo numerado "Nome 01", "Nome 02"…).
        const finalName = nomeFinalDoArquivo({ digitado: mediaName, alterado: nomeAlterado, arquivo: uploadFile.file.name, indice: i, total: files.length });

        // Upload thumbnail if exists
        let thumbnailUrl: string | null = null;
        if (uploadFile.thumbnailBlob) {
          try {
            const thumbName = `${uuidv4()}-thumb.jpg`;
            const thumbFileName = `thumbnails/${thumbName}`;

            const { data: thumbPresigned, error: thumbError } = await supabase.functions.invoke('get-upload-url', {
              body: {
                fileName: thumbFileName,
                contentType: 'image/jpeg',
                userId: user.id,
              }
            });

            if (thumbError || !thumbPresigned?.signedUrl) {
              console.warn('Failed to get presigned URL for thumbnail. Proceeding without thumbnail.', thumbError);
            } else {
              // Using fetch for the tiny thumbnail is fine, no progress needed
              const res = await fetch(thumbPresigned.signedUrl, {
                method: 'PUT',
                body: uploadFile.thumbnailBlob,
                headers: {
                  'Content-Type': 'image/jpeg',
                },
              });

              if (res.ok) {
                thumbnailUrl = thumbPresigned.publicUrl;
                console.log('[UPLOAD] Thumbnail upload successful');
              } else {
                console.warn('Thumbnail direct upload failed:', res.statusText);
              }
            }
          } catch (err) {
            console.warn('Non-fatal error uploading thumbnail. Proceeding with main video.', err);
          }
        }

        // Save to database
        const { data, error: dbError } = await supabase.from('media').insert({
          user_id: user.id,
          name: finalName,
          file_path: filePath,
          file_url: publicUrl,
          file_hash: fileHash,
          file_type: getFileType(uploadFile.file.type),
          file_size: uploadFile.file.size,
          mime_type: uploadFile.file.type,
          aspect_ratio: aspectRatio,
          thumbnail_url: thumbnailUrl,
          ...(uploadFile.durationMs ? { duration_ms: uploadFile.durationMs } : {}),
          ...(podeEscolherCliente && clienteId !== 'none' ? { cliente_id: clienteId } : {}),
        } as never)
          .select()
          .single();

        if (dbError) throw dbError;

        // [FASE 4] Trigger transcoding pipeline for videos
        if (data && getFileType(uploadFile.file.type) === 'video') {
            const { error: processError } = await supabase.functions.invoke('process-media', {
              body: {
                media_id: data.id,
                file_url: publicUrl,
                file_path: filePath,
                file_type: uploadFile.file.type,
                file_size: uploadFile.file.size,
                user_id: user.id,
              }
            });

            if (processError) {
              // Silently log the processing trigger error - the video IS uploaded and in the database.
              // The user can manually retry processing later or the cron job can pick it up.
              console.warn(`[TRANSCODE] Pipeline trigger failed: Edge Function returned non-2xx status code`, processError);
            } else {
              console.log('[TRANSCODE] Pipeline triggered successfully');
            }
        }

        // Add to playlist if selected
        if (selectedPlaylistId && selectedPlaylistId !== 'none' && data) {
          try {
            // Get current max position
            const { count } = await supabase
              .from('playlist_items')
              .select('*', { count: 'exact', head: true })
              .eq('playlist_id', selectedPlaylistId);

            const newPosition = count || 0;

            await supabase.from('playlist_items').insert({
              playlist_id: selectedPlaylistId,
              media_id: data.id,
              position: newPosition,
              // cada arquivo leva o SEU tempo (ou o valor digitado, se o usuário editou o campo)
              duration: durationForUpload({ touched: durationTouchedRef.current, typed: mediaDuration, detected: uploadFile.durationSeconds }),
              // Apply schedule if set
              start_time: null, // Simple upload doesn't set specific times per item yet, usually
              end_time: null,
              days: null,
            });
          } catch (playlistErr) {
            console.error('Error adding to playlist:', playlistErr);
            toast.error(`Mídia enviada, mas erro ao adicionar na playlist: ${mediaName}`);
          }
        }

        if (dbError) throw dbError;
        if (data?.id) idsEnviados.push(data.id as string);

        // Update status to complete
        setFiles(prev => prev.map((f, idx) =>
          idx === i ? { ...f, status: 'complete' as const, progress: 100 } : f
        ));
        
        currentSuccessCount++;

      } catch (error: unknown) {
        console.error('Upload error:', error);
        currentErrorCount++;
        const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido';
        toast.error(`Erro ao enviar ${uploadFile.file.name}: ${errorMessage}`);
        
        setFiles(prev => prev.map((f, idx) =>
          idx === i ? { ...f, status: 'error' as const, error: errorMessage } : f
        ));
      }
    }

    if (onUploadedIds && idsEnviados.length > 0) {
      try {
        await onUploadedIds(idsEnviados);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'erro desconhecido';
        toast.error(`Arquivos enviados, mas não entraram na pasta: ${msg}`);
      }
    }

    setIsUploading(false);

    if (currentSuccessCount > 0 && currentErrorCount === 0) {
      toast.success(`${currentSuccessCount} arquivo(s) enviado(s) com sucesso!`);
      onUploadComplete();
    } else if (currentSuccessCount > 0 && currentErrorCount > 0) {
      toast.warning(`${currentSuccessCount} arquivo(s) enviado(s), mas ${currentErrorCount} falharam.`);
      onUploadComplete();
    } else if (currentSuccessCount === 0 && currentErrorCount > 0) {
      // Do not close dialog, letting user see and correct the failing files
    }
  };

  // --- UPDATE MEDIA (Edit Mode) ---
  const updateMedia = async () => {
    if (!user || !editMedia) return;

    if (!mediaName.trim()) {
      toast.error('Por favor, preencha o nome da mídia');
      return;
    }

    setIsUploading(true);

    try {
      const updateData: Record<string, any> = {
        name: mediaName.trim(),
        aspect_ratio: aspectRatio,
        ...(podeEscolherCliente ? { cliente_id: clienteId === 'none' ? null : clienteId } : {}),
        // (sem "duration": a coluna nao existe em media e o PostgREST recusava TODA edicao com PGRST204)
      };

      // If user selected a new file, upload it and replace old one
      if (files.length > 0 && files[0].status === 'pending') {
        const newFile = files[0];

        // Calculate MD5 hash
        const fileHash = await calculateFileMD5(newFile.file);

        // Upload new file
        const isVideo = getFileType(newFile.file.type) === 'video';
        const fileExt = newFile.file.name.split('.').pop();
        const fileNameBase = `${uuidv4()}.${fileExt}`;
        const finalFileName = isVideo ? `temp/${fileNameBase}` : fileNameBase;
        
        const { publicUrl, filePath } = await uploadToR2WithProgress(
          newFile.file,
          finalFileName,
          newFile.file.type,
          user.id,
          () => {} // progress not tracked in edit flow
        );

        // Upload thumbnail for video
        let thumbnailUrl: string | null = null;
        if (newFile.thumbnailBlob) {
          try {
            const thumbName = `${uuidv4()}-thumb.jpg`;
            const thumbResult = await uploadToR2(
              newFile.thumbnailBlob,
              `thumbnails/${thumbName}`,
              'image/jpeg',
              user.id
            );
            thumbnailUrl = thumbResult.publicUrl;
          } catch (thumbErr) {
            console.warn('[EDIT] Thumbnail upload failed (non-fatal):', thumbErr);
          }
        }

        // Delete old file from storage (attempt both R2 and Supabase for safety during transition)
        try {
          if (editMedia.file_url.includes(r2Config.publicDomain || 'r2.dev')) {
            // [SECURITY FASE F] Delete via Edge Function autenticada (presigned DELETE),
            // nunca via credenciais no browser.
            await supabase.functions.invoke('delete-media-object', {
              body: { objectKey: editMedia.file_path },
            });
          } else {
            await supabase.storage.from('media').remove([editMedia.file_path]);
          }
        } catch (err) {
          console.warn('Could not delete old file:', err);
        }

        updateData.file_path = filePath;
        updateData.file_url = publicUrl;
        updateData.file_hash = fileHash;
        updateData.file_type = getFileType(newFile.file.type);
        updateData.file_size = newFile.file.size;
        updateData.mime_type = newFile.file.type;
        updateData.duration_ms = newFile.durationMs ?? null;
        if (thumbnailUrl) updateData.thumbnail_url = thumbnailUrl;
      }

      // Update database
      const { error: dbError } = await supabase
        .from('media')
        .update(updateData as TablesUpdate<'media'>)
        .eq('id', editMedia.id);

      if (dbError) throw dbError;

      // Update duration in playlist_items for all playlists containing this media (somente se o usuario alterou)
      if (durationTouched) {
        await supabase
          .from('playlist_items')
          .update({ duration: mediaDuration })
          .eq('media_id', editMedia.id);
      }

      // Add to playlist if selected
      if (selectedPlaylistId && selectedPlaylistId !== 'none') {
        try {
          // Get current max position
          const { count } = await supabase
            .from('playlist_items')
            .select('*', { count: 'exact', head: true })
            .eq('playlist_id', selectedPlaylistId);

          const newPosition = count || 0;

          // Check if already in this playlist
          const { data: existing } = await supabase
            .from('playlist_items')
            .select('id')
            .eq('playlist_id', selectedPlaylistId)
            .eq('media_id', editMedia.id)
            .maybeSingle();

          if (!existing) {
            await supabase.from('playlist_items').insert({
              playlist_id: selectedPlaylistId,
              media_id: editMedia.id,
              position: newPosition,
              duration: mediaDuration,
            });
          }
        } catch (playlistErr) {
          console.error('Error adding to playlist:', playlistErr);
          toast.error('Mídia atualizada, mas erro ao adicionar na playlist');
        }
      }

      toast.success('Mídia atualizada com sucesso!');
      onUploadComplete();
    } catch (error: unknown) {
      console.error('Update error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido';
      toast.error(`Erro ao atualizar: ${errorMessage}`);
    } finally {
      setIsUploading(false);
    }
  };

  const handleClose = () => {
    if (!isUploading) {
      setFiles([]);
      setMediaName('');
      setNomeAlterado(false);
      setCompanyName('');
      setSegment('');
      setMediaDuration(10);
      setScheduledDate(undefined);
      setAspectRatio('16x9');
      setSelectedPlaylistId('none');
      onOpenChange(false);
    }
  };

  const pendingFiles = files.filter(f => f.status === 'pending');
  const hasFilesToUpload = pendingFiles.length > 0;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditMode ? (editMedia?.file_type === 'audio' ? 'Editar áudio' : 'Editar Mídia') : (titulo ?? (somenteAudio ? 'Enviar áudio' : 'Upload de Mídias'))}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Preview da mídia atual (edit mode) */}
          {isEditMode && files.length === 0 && (
            <div className="rounded-lg border overflow-hidden bg-muted/30">
              <p className="text-xs text-muted-foreground px-3 pt-2">Mídia atual:</p>
              <div className="aspect-video max-h-40 flex items-center justify-center">
                {editMedia?.file_type === 'video' ? (
                  <video src={editMedia.file_url} className="h-full object-contain" muted />
                ) : editMedia?.file_type === 'image' ? (
                  <img src={editMedia.file_url} className="h-full object-contain" alt={editMedia.name} />
                ) : (
                  editMedia?.file_type === 'audio' && editMedia.file_url ? (
                    <div className="w-full px-3 pb-3"><PreviaDeAudio src={editMedia.file_url} titulo={editMedia.name} /></div>
                  ) : (
                  <div className="flex flex-col items-center text-muted-foreground">
                    <Music className="h-8 w-8" />
                    <span className="text-xs mt-1">Áudio</span>
                  </div>
                  )
                )}
              </div>
            </div>
          )}

          {/* Nome da Mídia */}
          <div className="space-y-2">
            <Label htmlFor="mediaName">{somenteAudio ? 'Nome do áudio' : 'Nome da Mídia'}</Label>
            <Input
              id="mediaName"
              placeholder={isEditMode ? (somenteAudio ? 'Digite o nome do áudio' : 'Digite o nome da mídia') : 'Preenchido sozinho com o nome do arquivo'}
              value={mediaName}
              onChange={(e) => { setMediaName(e.target.value); setNomeAlterado(e.target.value.trim() !== ''); }}
              aria-invalid={mostrarErros && isEditMode && !mediaName.trim()}
              className={mostrarErros && isEditMode && !mediaName.trim() ? 'border-destructive' : undefined}
            />
            {mostrarErros && isEditMode && !mediaName.trim() && <p className="text-xs text-destructive">Preencha o nome da mídia.</p>}
            {!isEditMode && files.length > 1 && !nomeAlterado && (
              <p className="text-xs text-muted-foreground" data-testid="dica-nomes-proprios">{files.length} arquivos: cada um será salvo com o próprio nome. Para dar outro nome a todos, digite aqui.</p>
            )}
            {!isEditMode && files.length > 1 && nomeAlterado && mediaName.trim() && (
              <p className="text-xs text-muted-foreground" data-testid="dica-nomes">
                {files.length} arquivos: serão salvos como “{nomeParaEnvio(mediaName, 0, files.length)}”, “{nomeParaEnvio(mediaName, 1, files.length)}”…
              </p>
            )}
          </div>

          {/* Nome da Empresa */}
          {!somenteAudio && (<>
          <div className="space-y-2">
            <Label htmlFor="companyName">Nome da Empresa</Label>
            <Input
              id="companyName"
              placeholder="Digite o nome da empresa"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              aria-invalid={mostrarErros && !companyName.trim()}
              className={mostrarErros && !companyName.trim() ? 'border-destructive' : undefined}
            />
            {mostrarErros && !companyName.trim() && <p className="text-xs text-destructive">Preencha o nome da empresa.</p>}
          </div>

          {/* Seguimento */}
          <div className="space-y-2">
            <Label htmlFor="segment">Seguimento</Label>
            <Select value={segment} onValueChange={setSegment}>
              <SelectTrigger aria-invalid={mostrarErros && !segment} className={mostrarErros && !segment ? 'border-destructive' : undefined}>
                <SelectValue placeholder="Selecione o seguimento" />
              </SelectTrigger>
              <SelectContent>
                {SEGMENTS.map((seg) => (
                  <SelectItem key={seg} value={seg}>
                    {seg}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {mostrarErros && !segment && <p className="text-xs text-destructive">Selecione o seguimento.</p>}
          </div>

          </>)}

          {/* F-418: Cliente desta mídia (relatório de inserções) */}
          {podeEscolherCliente && (
          <div className="space-y-2">
            <Label>Cliente desta mídia (recebe o relatório de inserções)</Label>
            <Select value={clienteId} onValueChange={setClienteId}>
              <SelectTrigger><SelectValue placeholder="Nenhum cliente" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Nenhum (conteúdo da casa)</SelectItem>
                {clientes.map((c) => (<SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>))}
              </SelectContent>
            </Select>
          </div>
          )}

          {/* Proporção de Tela */}
          {!somenteAudio && (
          <div className="space-y-2">
            <Label>Proporção de Tela</Label>
            <div className="grid grid-cols-2 gap-3">
              {/* 16x9 Horizontal */}
              <button
                type="button"
                onClick={() => setAspectRatio('16x9')}
                className={`flex items-center gap-3 p-4 rounded-lg border-2 transition-all ${aspectRatio === '16x9'
                  ? 'border-primary bg-primary/10'
                  : 'border-muted-foreground/25 hover:border-primary/50'
                  }`}
              >
                <div className="flex-shrink-0">
                  <Monitor className="h-8 w-8 text-primary" />
                </div>
                <div className="text-left">
                  <p className="font-medium text-sm">16x9</p>
                  <p className="text-xs text-muted-foreground">Horizontal</p>
                </div>
              </button>

              {/* 9x16 Vertical (deitado) */}
              <button
                type="button"
                onClick={() => setAspectRatio('9x16')}
                className={`flex items-center gap-3 p-4 rounded-lg border-2 transition-all ${aspectRatio === '9x16'
                  ? 'border-primary bg-primary/10'
                  : 'border-muted-foreground/25 hover:border-primary/50'
                  }`}
              >
                <div className="flex-shrink-0">
                  <Monitor className="h-8 w-8 text-primary rotate-90" />
                </div>
                <div className="text-left">
                  <p className="font-medium text-sm">9x16</p>
                  <p className="text-xs text-muted-foreground">Vertical</p>
                </div>
              </button>
            </div>
          </div>

          )}

          {/* Tempo de Mídia */}
          <div className="space-y-2">
            <Label htmlFor="mediaDuration">{somenteAudio ? 'Duração do áudio' : 'Tempo de Mídia'}</Label>
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-muted-foreground" />
              <Input
                id="mediaDuration"
                type="number"
                min={1}
                max={MAX_DURATION_SECONDS}
                value={mediaDuration}
                onChange={(e) => handleDurationChange(e.target.value)}
                className="w-24"
              />
              <span className="text-sm text-muted-foreground">
                segundos{mediaDuration >= 60 ? ` (= ${formatTotalDuration(clampDuration(mediaDuration))})` : ''}
              </span>
            </div>
            {(() => {
              const play = playbackOf(mediaDuration, mediaRealMs);
              if (!play || !mediaRealMs) return null;
              return (
                <p className={`text-xs font-mono ${play.cut ? 'text-amber-500' : 'text-emerald-500'}`} data-testid="upload-real-duration">
                  {play.cut
                    ? `Duração real: ${formatDurationMs(mediaRealMs)} — com ${mediaDuration} s a tela corta o final (toca ${formatDurationMs(play.playsMs)}).`
                    : `Duração real: ${formatDurationMs(mediaRealMs)} — a tela toca ${somenteAudio ? 'o áudio' : 'o vídeo'} inteiro.`}
                </p>
              );
            })()}
          </div>

          {/* Agendamento */}
          {!somenteAudio && (
          <div className="space-y-2">
            <Label>Agendamento</Label>
            <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !scheduledDate && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {scheduledDate ? (
                    format(scheduledDate, "PPP", { locale: ptBR })
                  ) : (
                    <span>Calendário</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={scheduledDate}
                  onSelect={(date) => {
                    setScheduledDate(date);
                    setCalendarOpen(false);
                  }}
                  locale={ptBR}
                  initialFocus
                  className="pointer-events-auto"
                />
              </PopoverContent>
            </Popover>
          </div>

          )}

          {/* Upload de Mídias */}
          <div className="space-y-2">
            <Label>{isEditMode ? 'Trocar Mídia (opcional)' : (somenteAudio ? 'Áudios' : 'Upload de Mídias')}</Label>
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onClick={() => fileInputRef.current?.click()}
              className={`
                border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors
                ${isDragging
                  ? 'border-primary bg-primary/5'
                  : 'border-muted-foreground/25 hover:border-primary/50'
                }
              `}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple={!isEditMode}
                accept={acceptedMimeTypes}
                onChange={(e) => handleFileSelect(e.target.files)}
                className="hidden"
              />
              <Upload className="h-10 w-10 mx-auto mb-3 text-muted-foreground" />
              <p className="text-base font-medium mb-1">
                {isEditMode ? 'Clique para trocar o arquivo' : (somenteAudio ? 'Arraste e solte seus áudios aqui' : 'Arraste e solte seus arquivos aqui')}
              </p>
              <p className="text-sm text-muted-foreground">
                {isEditMode ? 'Selecione um novo arquivo para substituir' : 'ou clique para selecionar'}
              </p>
              <p className="text-xs text-muted-foreground mt-2">
                {somenteAudio ? 'Suporta: MP3, WAV, AAC, OGG, M4A' : 'Suporta: Imagens (JPG, PNG, GIF, WebP), Vídeos (MP4, WebM), Áudios (MP3, WAV)'}
              </p>
            </div>
          </div>

          {/* Adicionar à Playlist (Opcional) */}
          {!semPlaylist && !somenteAudio && (
          <div className="space-y-2">
            <Label>{isEditMode ? 'Incluir na Playlist (Opcional)' : 'Adicionar à Playlist (Opcional)'}</Label>
            <div className="flex items-center gap-2">
              <ListPlus className="h-5 w-5 text-muted-foreground" />
              <Select value={selectedPlaylistId} onValueChange={setSelectedPlaylistId}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Selecione uma playlist (Opcional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Nenhuma (Apenas Galeria)</SelectItem>
                  {playlists.map((playlist) => (
                    <SelectItem key={playlist.id} value={playlist.id}>
                      {playlist.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          )}

          {/* File List */}
          {files.length > 0 && (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {files.map((uploadFile, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 p-3 rounded-lg bg-muted/50"
                >
                  <div className="flex-shrink-0 w-12 h-12 bg-black/5 rounded overflow-hidden flex items-center justify-center">
                    {uploadFile.thumbnailPreview ? (
                      <img src={uploadFile.thumbnailPreview} className="w-full h-full object-cover" alt="Cover" />
                    ) : getFileType(uploadFile.file.type) === 'image' ? (
                      <img src={URL.createObjectURL(uploadFile.file)} className="w-full h-full object-cover" alt="Preview" />
                    ) : getFileType(uploadFile.file.type) === 'video' ? (
                      <video
                        src={URL.createObjectURL(uploadFile.file)}
                        className="w-full h-full object-cover pointer-events-none"
                        muted
                        onLoadedMetadata={(e) => e.currentTarget.currentTime = 1.0}
                      />
                    ) : (
                      getFileIcon(getFileType(uploadFile.file.type))
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{uploadFile.file.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatFileSize(uploadFile.file.size)}
                      {uploadFile.durationMs ? ` · ${formatDurationMs(uploadFile.durationMs)}` : uploadFile.durationSeconds ? ` · ${formatTotalDuration(uploadFile.durationSeconds)}` : ''}
                    </p>
                    {getFileType(uploadFile.file.type) === 'audio' && uploadFile.status !== 'complete' && (
                      <div className="mt-1.5" data-testid="previa-do-envio"><PreviaDeAudio arquivo={uploadFile.file} titulo={uploadFile.file.name} duracaoMs={uploadFile.durationMs} /></div>
                    )}
                    {uploadFile.status === 'uploading' && (
                      <div className="mt-1">
                        <Progress value={uploadFile.progress} className="h-1.5" />
                        <p className="text-[10px] text-muted-foreground mt-0.5">{uploadFile.progress}%</p>
                      </div>
                    )}
                    {uploadFile.status === 'error' && (
                      <p className="text-xs text-destructive mt-1">{uploadFile.error}</p>
                    )}
                  </div>
                  {uploadFile.status === 'complete' ? (
                    <CheckCircle2 className="h-5 w-5 text-success" />
                  ) : uploadFile.status !== 'uploading' && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFile(index);
                      }}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2 pt-4">
          <Button variant="outline" onClick={handleClose} disabled={isUploading}>
            Cancelar
          </Button>
          {isEditMode ? (
            <Button
              onClick={updateMedia}
              disabled={isUploading}
              className="gradient-primary"
            >
              {isUploading ? 'Atualizando...' : 'Atualizar Mídia'}
            </Button>
          ) : (
            <Button
              onClick={uploadFiles}
              disabled={!hasFilesToUpload || isUploading}
              className="gradient-primary"
            >
              {isUploading ? 'Enviando...' : somenteAudio ? `Enviar ${pendingFiles.length} ${pendingFiles.length === 1 ? 'áudio' : 'áudios'}` : `Enviar ${pendingFiles.length} arquivo(s)`}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
