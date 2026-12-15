import type { ComponentProps, ImgHTMLAttributes, VideoHTMLAttributes } from 'react';
import { AvatarImage } from '@/components/ui/avatar';
import { useUrlAcessivel } from '@/lib/arquivoPrivado';

/** F-424: <img> que abre arquivo de pasta privada por link temporário. */
export function ImagemPrivada({ src, ...resto }: ImgHTMLAttributes<HTMLImageElement>) {
  const url = useUrlAcessivel(typeof src === 'string' ? src : undefined);
  if (!url) return <span className={resto.className} aria-hidden />;
  return <img src={url} {...resto} />;
}

/** F-424: <video> que abre arquivo de pasta privada por link temporário. */
export function VideoPrivado({ src, ...resto }: VideoHTMLAttributes<HTMLVideoElement>) {
  const url = useUrlAcessivel(typeof src === 'string' ? src : undefined);
  if (!url) return <span className={resto.className} aria-hidden />;
  return <video src={url} {...resto} />;
}

/** F-424: foto de perfil (Avatar) de pasta privada. */
export function AvatarImagemPrivada({ src, ...resto }: ComponentProps<typeof AvatarImage>) {
  const url = useUrlAcessivel(typeof src === 'string' ? src : undefined);
  return <AvatarImage src={url} {...resto} />;
}
