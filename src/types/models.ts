export type Playlist = {
    id: string;
    name: string;
    description: string | null;
    is_active: boolean;
    created_at: string;
    updated_at?: string;
    company_id?: string;
    cover_url?: string | null;
    // Computed properties
    item_count?: number;
    total_duration?: number;
    resolution?: string;
    audio_enabled?: boolean;
};

export type MediaType = 'image' | 'video' | 'website' | 'youtube' | 'audio';

export type Media = {
    id: string;
    name: string;
    file_path: string;
    file_url: string;
    file_type: MediaType;
    thumbnail_url?: string | null;
    duration?: number;
    created_at: string;
    file_size?: number;
    mime_type?: string;
    aspect_ratio?: string;
    file_hash?: string;
    processing_status?: string | null;
    /** Duração exata do vídeo/áudio em ms (null = desconhecida). */
    duration_ms?: number | null;
};


export interface ExternalLink {
    id: string;
    title: string;
    url: string;
    platform: string;
    thumbnail_url: string | null;
    is_active?: boolean;
}

export type WidgetType = 'clock' | 'weather' | 'rss' | 'institutional' | 'offer' | 'advertising' | 'social' | 'instagram' | 'youtube' | 'sports' | 'sports_news';

export interface WidgetConfig {
    // Modelo da Galeria de Widgets (src/lib/widgetCatalog.ts); ausente = clássico do tipo
    template?: string;
    theme?: string;
    // Common
    backgroundImage?: string | null;
    backgroundImageLandscape?: string | null;
    backgroundImagePortrait?: string | null;
    position?: string;

    // Clock
    showDate?: boolean;
    showSeconds?: boolean;

    // Weather
    latitude?: number;
    longitude?: number;
    locationName?: string;

    // RSS
    feedUrl?: string;
    maxItems?: number;
    scrollSpeed?: number;
    variant?: 'full' | 'compact';
    // Notícias automáticas (motor de notícias): sem feedUrl lido pelo Player — o servidor entrega as manchetes prontas
    origem?: 'agencia-brasil';
    categoria?: string;

    // Esportes (Sports Engine): dados globais já validados, resolvidos no servidor
    competicoes?: string[];
    modo?: 'resultados' | 'proximos' | 'hoje';
    limite?: number;
    time?: string;

    // Institucional / Aviso
    selo?: string;
    titulo?: string;
    texto?: string;
    linhas?: Array<{ rotulo: string; valor: string }>;
    contato?: string;
    endereco?: string;
    site?: string;
    cta?: string;
    // Oferta: só a referência; preços e itens vêm do cadastro de ofertas
    ofertaId?: string;
    // Publicidade: só a referência; título, datas e criativos vêm da campanha
    campanhaId?: string;
    // Cores do Relógio/Clima Futurista: paleta escolhida (id), cor base da Personalizada e as cores resolvidas (lidas pelo Player)
    paleta?: string;
    corBase?: string;
    cores?: { c1: string; c2: string; c3: string; brilho: string; selo: string; seloTexto: string };
    // YouTube (player oficial): link do vídeo, Shorts, live ou playlist
    youtubeUrl?: string;
    // Social / Instagram: post montado com o que o usuário enviou (sem raspar rede social)
    rede?: 'instagram' | 'facebook' | 'tiktok' | 'linkedin' | 'x' | 'geral';
    perfil?: string;
    autor?: string;
    imagemPost?: string | null;
    // QR Code (qualquer modelo que o exiba)
    qrConteudo?: string;
    qrLegenda?: string;
}

export type Widget = {
    id: string;
    name: string;
    widget_type: WidgetType;
    config: WidgetConfig;
    is_active: boolean;
    thumbnail_url?: string | null;
    created_at?: string;
    user_id?: string;
};

export type PlaylistItem = {
    id: string;
    playlist_id: string;
    media_id: string | null;
    widget_id: string | null;
    external_link_id: string | null;
    /** Pasta inteira da Biblioteca (F-93): o Player toca um conteúdo da pasta por volta. */
    biblioteca_pasta_id?: string | null;
    pasta?: { id: string; nome: string } | null;
    position: number;
    duration: number;
    created_at: string;
    media?: Media | null;
    widget?: Widget | null;
    external_link?: ExternalLink | null;
    start_time?: string | null;
    end_time?: string | null;
    days?: number[] | null;
};

export type ScreenStatus = 'online' | 'offline' | 'playing' | 'error';
export type ScreenOrientation = 'landscape' | 'portrait';

export type Screen = {
    id: string;
    name: string;
    // quem cadastrou a tela (dono, gestor ou anunciante) — F-396
    user_id?: string | null;
    description?: string | null;
    location?: string | null;
    orientation: ScreenOrientation;
    playlist_id?: string | null;
    last_ping_at?: string | null;
    ip_address?: string | null;
    version?: string | null;
    is_active: boolean;
    created_at: string;
    status?: ScreenStatus; // Computed
    playlist?: Playlist | null; // Joined playlist
    custom_id?: string | null;
    codigo_operacional?: string | null;
    resolution?: string;
    bound_device_id?: string | null;
};

export type RemoteCommandType = 'reload' | 'reboot' | 'screenshot';

export type RemoteCommand = {
    id: string;
    screen_id: string;
    command: RemoteCommandType;
    payload?: unknown;
    status: 'pending' | 'executed' | 'failed';
    created_at: string;
    executed_at?: string | null;
};
