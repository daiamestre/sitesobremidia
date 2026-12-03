export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      agenda_visitas: {
        Row: {
          cliente_id: string | null
          created_at: string
          data_agendada: string
          descricao: string | null
          empresa_operadora_id: string
          id: string
          representante_id: string
          status: string
          tipo_visita: string
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cliente_id?: string | null
          created_at?: string
          data_agendada: string
          descricao?: string | null
          empresa_operadora_id: string
          id?: string
          representante_id: string
          status?: string
          tipo_visita?: string
          titulo: string
          updated_at?: string
        }
        Update: {
          cliente_id?: string | null
          created_at?: string
          data_agendada?: string
          descricao?: string | null
          empresa_operadora_id?: string
          id?: string
          representante_id?: string
          status?: string
          tipo_visita?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "agenda_visitas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agenda_visitas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "agenda_visitas_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agenda_visitas_representante_id_fkey"
            columns: ["representante_id"]
            isOneToOne: false
            referencedRelation: "representantes"
            referencedColumns: ["id"]
          },
        ]
      }
      agendamento_auditoria: {
        Row: {
          agendamento_id: string
          created_at: string
          detalhes: Json | null
          evento: string
          id: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          agendamento_id: string
          created_at?: string
          detalhes?: Json | null
          evento: string
          id?: string
          usuario_id?: string | null
        }
        Update: {
          agendamento_id?: string
          created_at?: string
          detalhes?: Json | null
          evento?: string
          id?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agendamento_auditoria_agendamento_id_fkey"
            columns: ["agendamento_id"]
            isOneToOne: false
            referencedRelation: "agendamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agendamento_auditoria_agendamento_id_fkey"
            columns: ["agendamento_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_campanha"
            referencedColumns: ["agendamento_id"]
          },
          {
            foreignKeyName: "agendamento_auditoria_agendamento_id_fkey"
            columns: ["agendamento_id"]
            isOneToOne: false
            referencedRelation: "dw_fact_exibicao"
            referencedColumns: ["agendamento_id"]
          },
          {
            foreignKeyName: "agendamento_auditoria_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      agendamento_conflitos: {
        Row: {
          agendamento_exist_id: string | null
          agendamento_novo_id: string | null
          created_at: string
          id: string
          motivo: string
          resolvido: boolean
          screen_id: string | null
        }
        ComputedFields: never
        Insert: {
          agendamento_exist_id?: string | null
          agendamento_novo_id?: string | null
          created_at?: string
          id?: string
          motivo: string
          resolvido?: boolean
          screen_id?: string | null
        }
        Update: {
          agendamento_exist_id?: string | null
          agendamento_novo_id?: string | null
          created_at?: string
          id?: string
          motivo?: string
          resolvido?: boolean
          screen_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agendamento_conflitos_agendamento_exist_id_fkey"
            columns: ["agendamento_exist_id"]
            isOneToOne: false
            referencedRelation: "agendamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agendamento_conflitos_agendamento_exist_id_fkey"
            columns: ["agendamento_exist_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_campanha"
            referencedColumns: ["agendamento_id"]
          },
          {
            foreignKeyName: "agendamento_conflitos_agendamento_exist_id_fkey"
            columns: ["agendamento_exist_id"]
            isOneToOne: false
            referencedRelation: "dw_fact_exibicao"
            referencedColumns: ["agendamento_id"]
          },
          {
            foreignKeyName: "agendamento_conflitos_agendamento_novo_id_fkey"
            columns: ["agendamento_novo_id"]
            isOneToOne: false
            referencedRelation: "agendamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agendamento_conflitos_agendamento_novo_id_fkey"
            columns: ["agendamento_novo_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_campanha"
            referencedColumns: ["agendamento_id"]
          },
          {
            foreignKeyName: "agendamento_conflitos_agendamento_novo_id_fkey"
            columns: ["agendamento_novo_id"]
            isOneToOne: false
            referencedRelation: "dw_fact_exibicao"
            referencedColumns: ["agendamento_id"]
          },
          {
            foreignKeyName: "agendamento_conflitos_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_tela"
            referencedColumns: ["tela_id"]
          },
          {
            foreignKeyName: "agendamento_conflitos_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "screens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agendamento_conflitos_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "vw_offline_screens"
            referencedColumns: ["id"]
          },
        ]
      }
      agendamento_historico: {
        Row: {
          agendamento_id: string
          criado_em: string
          criado_por: string | null
          dias_semana: number[] | null
          empresa_operadora_id: string
          hora_fim: string
          hora_inicio: string
          id: string
          playlist_id: string | null
          screen_id: string | null
        }
        ComputedFields: never
        Insert: {
          agendamento_id: string
          criado_em?: string
          criado_por?: string | null
          dias_semana?: number[] | null
          empresa_operadora_id: string
          hora_fim?: string
          hora_inicio?: string
          id?: string
          playlist_id?: string | null
          screen_id?: string | null
        }
        Update: {
          agendamento_id?: string
          criado_em?: string
          criado_por?: string | null
          dias_semana?: number[] | null
          empresa_operadora_id?: string
          hora_fim?: string
          hora_inicio?: string
          id?: string
          playlist_id?: string | null
          screen_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agendamento_historico_agendamento_id_fkey"
            columns: ["agendamento_id"]
            isOneToOne: false
            referencedRelation: "agendamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agendamento_historico_agendamento_id_fkey"
            columns: ["agendamento_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_campanha"
            referencedColumns: ["agendamento_id"]
          },
          {
            foreignKeyName: "agendamento_historico_agendamento_id_fkey"
            columns: ["agendamento_id"]
            isOneToOne: false
            referencedRelation: "dw_fact_exibicao"
            referencedColumns: ["agendamento_id"]
          },
          {
            foreignKeyName: "agendamento_historico_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agendamento_historico_playlist_id_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agendamento_historico_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_tela"
            referencedColumns: ["tela_id"]
          },
          {
            foreignKeyName: "agendamento_historico_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "screens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agendamento_historico_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "vw_offline_screens"
            referencedColumns: ["id"]
          },
        ]
      }
      agendamento_telas: {
        Row: {
          agendamento_id: string
          created_at: string
          id: string
          last_synced_at: string | null
          screen_id: string
          status_sync: string
        }
        ComputedFields: never
        Insert: {
          agendamento_id: string
          created_at?: string
          id?: string
          last_synced_at?: string | null
          screen_id: string
          status_sync?: string
        }
        Update: {
          agendamento_id?: string
          created_at?: string
          id?: string
          last_synced_at?: string | null
          screen_id?: string
          status_sync?: string
        }
        Relationships: [
          {
            foreignKeyName: "agendamento_telas_agendamento_id_fkey"
            columns: ["agendamento_id"]
            isOneToOne: false
            referencedRelation: "agendamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agendamento_telas_agendamento_id_fkey"
            columns: ["agendamento_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_campanha"
            referencedColumns: ["agendamento_id"]
          },
          {
            foreignKeyName: "agendamento_telas_agendamento_id_fkey"
            columns: ["agendamento_id"]
            isOneToOne: false
            referencedRelation: "dw_fact_exibicao"
            referencedColumns: ["agendamento_id"]
          },
          {
            foreignKeyName: "agendamento_telas_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_tela"
            referencedColumns: ["tela_id"]
          },
          {
            foreignKeyName: "agendamento_telas_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "screens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agendamento_telas_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "vw_offline_screens"
            referencedColumns: ["id"]
          },
        ]
      }
      agendamentos: {
        Row: {
          cliente_id: string | null
          contrato_id: string | null
          created_at: string
          created_by: string | null
          deleted_at: string | null
          dias_semana: string[] | null
          empresa_operadora_id: string
          fim: string
          hora_fim: string | null
          hora_inicio: string | null
          id: string
          inicio: string
          insercoes_por_hora: number | null
          media_id: string | null
          pedido_insercao_id: string
          playlist_id: string | null
          prioridade: number
          producao_id: string | null
          status: string
          timezone: string
          titulo: string
          total_telas: number | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          cliente_id?: string | null
          contrato_id?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          dias_semana?: string[] | null
          empresa_operadora_id: string
          fim: string
          hora_fim?: string | null
          hora_inicio?: string | null
          id?: string
          inicio: string
          insercoes_por_hora?: number | null
          media_id?: string | null
          pedido_insercao_id: string
          playlist_id?: string | null
          prioridade?: number
          producao_id?: string | null
          status?: string
          timezone?: string
          titulo: string
          total_telas?: number | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          cliente_id?: string | null
          contrato_id?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          dias_semana?: string[] | null
          empresa_operadora_id?: string
          fim?: string
          hora_fim?: string | null
          hora_inicio?: string | null
          id?: string
          inicio?: string
          insercoes_por_hora?: number | null
          media_id?: string | null
          pedido_insercao_id?: string
          playlist_id?: string | null
          prioridade?: number
          producao_id?: string | null
          status?: string
          timezone?: string
          titulo?: string
          total_telas?: number | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agendamentos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agendamentos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "agendamentos_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agendamentos_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_contrato"
            referencedColumns: ["contrato_id"]
          },
          {
            foreignKeyName: "agendamentos_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agendamentos_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "medias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agendamentos_pedido_insercao_id_fkey"
            columns: ["pedido_insercao_id"]
            isOneToOne: false
            referencedRelation: "pedidos_insercao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agendamentos_playlist_id_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agendamentos_producao_id_fkey"
            columns: ["producao_id"]
            isOneToOne: false
            referencedRelation: "ordens_producao"
            referencedColumns: ["id"]
          },
        ]
      }
      agente_ia_acoes: {
        Row: {
          criado_em: string
          decidido_em: string | null
          empresa_operadora_id: string
          id: string
          parametros: NonNullable<Json>
          resultado: Json | null
          resumo: string
          status: string
          tipo: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          decidido_em?: string | null
          empresa_operadora_id: string
          id?: string
          parametros: NonNullable<Json>
          resultado?: Json | null
          resumo: string
          status?: string
          tipo: string
          usuario_id: string
        }
        Update: {
          criado_em?: string
          decidido_em?: string | null
          empresa_operadora_id?: string
          id?: string
          parametros?: NonNullable<Json>
          resultado?: Json | null
          resumo?: string
          status?: string
          tipo?: string
          usuario_id?: string
        }
        Relationships: []
      }
      agente_ia_registros: {
        Row: {
          criado_em: string
          empresa_operadora_id: string | null
          erro: string | null
          ferramentas: string[]
          id: string
          modelo: string | null
          ms: number | null
          pergunta: string
          provedor: string | null
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          empresa_operadora_id?: string | null
          erro?: string | null
          ferramentas?: string[]
          id?: string
          modelo?: string | null
          ms?: number | null
          pergunta: string
          provedor?: string | null
          usuario_id: string
        }
        Update: {
          criado_em?: string
          empresa_operadora_id?: string | null
          erro?: string | null
          ferramentas?: string[]
          id?: string
          modelo?: string | null
          ms?: number | null
          pergunta?: string
          provedor?: string | null
          usuario_id?: string
        }
        Relationships: []
      }
      ai_auditoria: {
        Row: {
          created_at: string
          detalhes: Json | null
          empresa_operadora_id: string | null
          id: string
          prompt: string
          resposta: string
          tempo_ms: number
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detalhes?: Json | null
          empresa_operadora_id?: string | null
          id?: string
          prompt: string
          resposta: string
          tempo_ms?: number
          usuario_id?: string | null
        }
        Update: {
          created_at?: string
          detalhes?: Json | null
          empresa_operadora_id?: string | null
          id?: string
          prompt?: string
          resposta?: string
          tempo_ms?: number
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_auditoria_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_auditoria_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_predicoes: {
        Row: {
          confianca: number | null
          created_at: string
          empresa_operadora_id: string
          id: string
          modelo: string
          origem: string
          previsao: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          confianca?: number | null
          created_at?: string
          empresa_operadora_id: string
          id?: string
          modelo?: string
          origem?: string
          previsao?: NonNullable<Json>
        }
        Update: {
          confianca?: number | null
          created_at?: string
          empresa_operadora_id?: string
          id?: string
          modelo?: string
          origem?: string
          previsao?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "ai_predicoes_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      analytics_auditoria: {
        Row: {
          created_at: string
          detalhes: Json | null
          empresa_operadora_id: string | null
          evento: string
          id: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detalhes?: Json | null
          empresa_operadora_id?: string | null
          evento: string
          id?: string
          usuario_id?: string | null
        }
        Update: {
          created_at?: string
          detalhes?: Json | null
          empresa_operadora_id?: string | null
          evento?: string
          id?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "analytics_auditoria_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "analytics_auditoria_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      app_releases: {
        Row: {
          apk_url: string
          canal: string
          created_at: string | null
          id: string
          is_mandatory: boolean | null
          release_notes: string | null
          rollout_percent: number | null
          screen_ids: string[] | null
          sha256: string | null
          version_code: number
          version_name: string
        }
        ComputedFields: never
        Insert: {
          apk_url: string
          canal?: string
          created_at?: string | null
          id?: string
          is_mandatory?: boolean | null
          release_notes?: string | null
          rollout_percent?: number | null
          screen_ids?: string[] | null
          sha256?: string | null
          version_code: number
          version_name: string
        }
        Update: {
          apk_url?: string
          canal?: string
          created_at?: string | null
          id?: string
          is_mandatory?: boolean | null
          release_notes?: string | null
          rollout_percent?: number | null
          screen_ids?: string[] | null
          sha256?: string | null
          version_code?: number
          version_name?: string
        }
        Relationships: []
      }
      aprovacoes: {
        Row: {
          aprovado_por_email: string
          aprovado_por_nome: string
          campanha_id: string
          data_aprovacao: string
          id: string
          observacoes: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          aprovado_por_email: string
          aprovado_por_nome: string
          campanha_id: string
          data_aprovacao?: string
          id?: string
          observacoes?: string | null
          status: string
        }
        Update: {
          aprovado_por_email?: string
          aprovado_por_nome?: string
          campanha_id?: string
          data_aprovacao?: string
          id?: string
          observacoes?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "aprovacoes_campanha_id_fkey"
            columns: ["campanha_id"]
            isOneToOne: false
            referencedRelation: "campanhas"
            referencedColumns: ["id"]
          },
        ]
      }
      artes: {
        Row: {
          campanha_id: string
          created_at: string
          duracao_segundos: number | null
          id: string
          thumbnail_url: string | null
          tipo_midia: string
          titulo: string
          updated_at: string
          url_arquivo: string
          versao_atual: number
        }
        ComputedFields: never
        Insert: {
          campanha_id: string
          created_at?: string
          duracao_segundos?: number | null
          id?: string
          thumbnail_url?: string | null
          tipo_midia: string
          titulo: string
          updated_at?: string
          url_arquivo: string
          versao_atual?: number
        }
        Update: {
          campanha_id?: string
          created_at?: string
          duracao_segundos?: number | null
          id?: string
          thumbnail_url?: string | null
          tipo_midia?: string
          titulo?: string
          updated_at?: string
          url_arquivo?: string
          versao_atual?: number
        }
        Relationships: [
          {
            foreignKeyName: "artes_campanha_id_fkey"
            columns: ["campanha_id"]
            isOneToOne: false
            referencedRelation: "campanhas"
            referencedColumns: ["id"]
          },
        ]
      }
      assinatura_auditoria: {
        Row: {
          created_at: string
          detalhes: Json | null
          empresa_operadora_id: string
          evento: string
          id: string
          ip: string | null
          user_agent: string | null
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detalhes?: Json | null
          empresa_operadora_id: string
          evento: string
          id?: string
          ip?: string | null
          user_agent?: string | null
          usuario_id?: string | null
        }
        Update: {
          created_at?: string
          detalhes?: Json | null
          empresa_operadora_id?: string
          evento?: string
          id?: string
          ip?: string | null
          user_agent?: string | null
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "assinatura_auditoria_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assinatura_auditoria_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      assinatura_eventos: {
        Row: {
          assinatura_id: string
          created_at: string
          detalhes: Json | null
          evento: string
          id: string
        }
        ComputedFields: never
        Insert: {
          assinatura_id: string
          created_at?: string
          detalhes?: Json | null
          evento: string
          id?: string
        }
        Update: {
          assinatura_id?: string
          created_at?: string
          detalhes?: Json | null
          evento?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assinatura_eventos_assinatura_id_fkey"
            columns: ["assinatura_id"]
            isOneToOne: false
            referencedRelation: "assinaturas"
            referencedColumns: ["id"]
          },
        ]
      }
      assinaturas: {
        Row: {
          assinado_em: string | null
          assinado_por_usuario_id: string | null
          cancelado_em: string | null
          contrato_id: string
          created_at: string
          dados_assinatura: Json | null
          document_hash: string | null
          empresa_operadora_id: string
          envelope_id: string
          expira_em: string | null
          id: string
          ip_assinatura: string | null
          metodo: string | null
          pdf_assinado_key: string | null
          pdf_original_key: string | null
          provedor: string
          signatario_cpf_cnpj: string | null
          signatario_email: string | null
          signatario_nome: string | null
          status: string
          updated_at: string
          user_agent_assinatura: string | null
          visualizado_em: string | null
        }
        ComputedFields: never
        Insert: {
          assinado_em?: string | null
          assinado_por_usuario_id?: string | null
          cancelado_em?: string | null
          contrato_id: string
          created_at?: string
          dados_assinatura?: Json | null
          document_hash?: string | null
          empresa_operadora_id: string
          envelope_id: string
          expira_em?: string | null
          id?: string
          ip_assinatura?: string | null
          metodo?: string | null
          pdf_assinado_key?: string | null
          pdf_original_key?: string | null
          provedor?: string
          signatario_cpf_cnpj?: string | null
          signatario_email?: string | null
          signatario_nome?: string | null
          status?: string
          updated_at?: string
          user_agent_assinatura?: string | null
          visualizado_em?: string | null
        }
        Update: {
          assinado_em?: string | null
          assinado_por_usuario_id?: string | null
          cancelado_em?: string | null
          contrato_id?: string
          created_at?: string
          dados_assinatura?: Json | null
          document_hash?: string | null
          empresa_operadora_id?: string
          envelope_id?: string
          expira_em?: string | null
          id?: string
          ip_assinatura?: string | null
          metodo?: string | null
          pdf_assinado_key?: string | null
          pdf_original_key?: string | null
          provedor?: string
          signatario_cpf_cnpj?: string | null
          signatario_email?: string | null
          signatario_nome?: string | null
          status?: string
          updated_at?: string
          user_agent_assinatura?: string | null
          visualizado_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "assinaturas_assinado_por_usuario_id_fkey"
            columns: ["assinado_por_usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assinaturas_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assinaturas_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_contrato"
            referencedColumns: ["contrato_id"]
          },
          {
            foreignKeyName: "assinaturas_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      assinaturas_digitais: {
        Row: {
          assinado_em: string | null
          contrato_versao_id: string
          created_at: string
          id: string
          ip_assinatura: string | null
          signatario_cpf: string
          signatario_email: string
          signatario_nome: string
          status: string
          token_assinatura: string | null
          updated_at: string
          user_agent_assinatura: string | null
        }
        ComputedFields: never
        Insert: {
          assinado_em?: string | null
          contrato_versao_id: string
          created_at?: string
          id?: string
          ip_assinatura?: string | null
          signatario_cpf: string
          signatario_email: string
          signatario_nome: string
          status?: string
          token_assinatura?: string | null
          updated_at?: string
          user_agent_assinatura?: string | null
        }
        Update: {
          assinado_em?: string | null
          contrato_versao_id?: string
          created_at?: string
          id?: string
          ip_assinatura?: string | null
          signatario_cpf?: string
          signatario_email?: string
          signatario_nome?: string
          status?: string
          token_assinatura?: string | null
          updated_at?: string
          user_agent_assinatura?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "assinaturas_digitais_contrato_versao_id_fkey"
            columns: ["contrato_versao_id"]
            isOneToOne: false
            referencedRelation: "contrato_versoes"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_events: {
        Row: {
          action: string
          actor_email: string
          actor_user_id: string | null
          created_at: string | null
          id: string
          ip_address: string | null
          metadata: Json | null
          module: string
          organization_id: string | null
          target_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_email: string
          actor_user_id?: string | null
          created_at?: string | null
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          module: string
          organization_id?: string | null
          target_id?: string | null
        }
        Update: {
          action?: string
          actor_email?: string
          actor_user_id?: string | null
          created_at?: string | null
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          module?: string
          organization_id?: string | null
          target_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_events_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      auditoria_logs: {
        Row: {
          acao: string
          data_hora: string
          empresa_operadora_id: string | null
          entidade_id: string
          entidade_tipo: string
          id: number
          ip_address: string | null
          observacoes: string | null
          status_anterior: string | null
          status_novo: string | null
          user_agent: string | null
          usuario_email: string | null
          usuario_id: string | null
          usuario_role: string | null
          valor_antigo: Json | null
          valor_novo: Json | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          data_hora?: string
          empresa_operadora_id?: string | null
          entidade_id: string
          entidade_tipo: string
          id?: number
          ip_address?: string | null
          observacoes?: string | null
          status_anterior?: string | null
          status_novo?: string | null
          user_agent?: string | null
          usuario_email?: string | null
          usuario_id?: string | null
          usuario_role?: string | null
          valor_antigo?: Json | null
          valor_novo?: Json | null
        }
        Update: {
          acao?: string
          data_hora?: string
          empresa_operadora_id?: string | null
          entidade_id?: string
          entidade_tipo?: string
          id?: number
          ip_address?: string | null
          observacoes?: string | null
          status_anterior?: string | null
          status_novo?: string | null
          user_agent?: string | null
          usuario_email?: string | null
          usuario_id?: string | null
          usuario_role?: string | null
          valor_antigo?: Json | null
          valor_novo?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "auditoria_logs_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      aviso_visto: {
        Row: {
          assinatura: string
          chave: string
          usuario_id: string
          visto_em: string
        }
        ComputedFields: never
        Insert: {
          assinatura: string
          chave: string
          usuario_id: string
          visto_em?: string
        }
        Update: {
          assinatura?: string
          chave?: string
          usuario_id?: string
          visto_em?: string
        }
        Relationships: [
          {
            foreignKeyName: "aviso_visto_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      bi_agendamentos: {
        Row: {
          created_at: string
          destinatarios: NonNullable<Json>
          empresa_operadora_id: string
          frequencia: string
          id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          destinatarios?: NonNullable<Json>
          empresa_operadora_id: string
          frequencia: string
          id?: string
          status?: string
        }
        Update: {
          created_at?: string
          destinatarios?: NonNullable<Json>
          empresa_operadora_id?: string
          frequencia?: string
          id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "bi_agendamentos_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      bi_exportacoes: {
        Row: {
          created_at: string
          detalhes: Json | null
          empresa_operadora_id: string
          formato: string
          id: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detalhes?: Json | null
          empresa_operadora_id: string
          formato: string
          id?: string
          usuario_id?: string | null
        }
        Update: {
          created_at?: string
          detalhes?: Json | null
          empresa_operadora_id?: string
          formato?: string
          id?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bi_exportacoes_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bi_exportacoes_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      bi_snapshots: {
        Row: {
          empresa_operadora_id: string
          gerado_em: string
          gerado_por: string | null
          id: string
          payload: NonNullable<Json>
          tipo_relatorio: string
        }
        ComputedFields: never
        Insert: {
          empresa_operadora_id: string
          gerado_em?: string
          gerado_por?: string | null
          id?: string
          payload: NonNullable<Json>
          tipo_relatorio: string
        }
        Update: {
          empresa_operadora_id?: string
          gerado_em?: string
          gerado_por?: string | null
          id?: string
          payload?: NonNullable<Json>
          tipo_relatorio?: string
        }
        Relationships: [
          {
            foreignKeyName: "bi_snapshots_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      biblioteca_itens: {
        Row: {
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          descricao: string | null
          id: string
          media_id: string
          ordem: number
          pasta_id: string
          tags: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          descricao?: string | null
          id?: string
          media_id: string
          ordem?: number
          pasta_id: string
          tags?: string[]
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          descricao?: string | null
          id?: string
          media_id?: string
          ordem?: number
          pasta_id?: string
          tags?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "biblioteca_itens_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "media"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "biblioteca_itens_pasta_id_fkey"
            columns: ["pasta_id"]
            isOneToOne: false
            referencedRelation: "biblioteca_pastas"
            referencedColumns: ["id"]
          },
        ]
      }
      biblioteca_midias: {
        Row: {
          cliente_id: string | null
          created_at: string
          duracao_segundos: number | null
          empresa_operadora_id: string
          id: string
          metadados: Json | null
          resolucao: string | null
          storage_url: string
          tamanho_bytes: number
          thumbnail_url: string | null
          tipo_midia: string
          titulo: string
          updated_at: string
          versao: number
        }
        ComputedFields: never
        Insert: {
          cliente_id?: string | null
          created_at?: string
          duracao_segundos?: number | null
          empresa_operadora_id: string
          id?: string
          metadados?: Json | null
          resolucao?: string | null
          storage_url: string
          tamanho_bytes?: number
          thumbnail_url?: string | null
          tipo_midia: string
          titulo: string
          updated_at?: string
          versao?: number
        }
        Update: {
          cliente_id?: string | null
          created_at?: string
          duracao_segundos?: number | null
          empresa_operadora_id?: string
          id?: string
          metadados?: Json | null
          resolucao?: string | null
          storage_url?: string
          tamanho_bytes?: number
          thumbnail_url?: string | null
          tipo_midia?: string
          titulo?: string
          updated_at?: string
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "biblioteca_midias_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "biblioteca_midias_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "biblioteca_midias_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      biblioteca_pastas: {
        Row: {
          capa_url: string | null
          conteudo_automatico: string | null
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          descricao: string | null
          empresa_operadora_id: string
          id: string
          nome: string
          ordem: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          capa_url?: string | null
          conteudo_automatico?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          descricao?: string | null
          empresa_operadora_id: string
          id?: string
          nome: string
          ordem?: number
          updated_at?: string
        }
        Update: {
          capa_url?: string | null
          conteudo_automatico?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          descricao?: string | null
          empresa_operadora_id?: string
          id?: string
          nome?: string
          ordem?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "biblioteca_pastas_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      campanha_arte_versoes: {
        Row: {
          arte_id: string
          created_at: string
          created_by: string | null
          id: string
          numero_versao: number
          observacoes: string | null
          thumbnail_url: string | null
          url_arquivo: string
        }
        ComputedFields: never
        Insert: {
          arte_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          numero_versao: number
          observacoes?: string | null
          thumbnail_url?: string | null
          url_arquivo: string
        }
        Update: {
          arte_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          numero_versao?: number
          observacoes?: string | null
          thumbnail_url?: string | null
          url_arquivo?: string
        }
        Relationships: [
          {
            foreignKeyName: "campanha_arte_versoes_arte_id_fkey"
            columns: ["arte_id"]
            isOneToOne: false
            referencedRelation: "artes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campanha_arte_versoes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      campanha_midias: {
        Row: {
          campanha_id: string
          content_type: string | null
          created_at: string
          file_name: string
          id: string
          size_bytes: number | null
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          campanha_id: string
          content_type?: string | null
          created_at?: string
          file_name: string
          id?: string
          size_bytes?: number | null
          storage_path: string
        }
        Update: {
          campanha_id?: string
          content_type?: string | null
          created_at?: string
          file_name?: string
          id?: string
          size_bytes?: number | null
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "campanha_midias_campanha_id_fkey"
            columns: ["campanha_id"]
            isOneToOne: false
            referencedRelation: "campanhas"
            referencedColumns: ["id"]
          },
        ]
      }
      campanha_telas: {
        Row: {
          campanha_id: string
          created_at: string
          id: string
          ponto_id: string
        }
        ComputedFields: never
        Insert: {
          campanha_id: string
          created_at?: string
          id?: string
          ponto_id: string
        }
        Update: {
          campanha_id?: string
          created_at?: string
          id?: string
          ponto_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "campanha_telas_campanha_id_fkey"
            columns: ["campanha_id"]
            isOneToOne: false
            referencedRelation: "campanhas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campanha_telas_ponto_id_fkey"
            columns: ["ponto_id"]
            isOneToOne: false
            referencedRelation: "pontos"
            referencedColumns: ["id"]
          },
        ]
      }
      campanhas: {
        Row: {
          cliente_id: string
          codigo_campanha: number | null
          codigo_publico: string | null
          contrato_id: string
          created_at: string
          created_by: string | null
          data_fim: string
          data_inicio: string
          delete_reason: string | null
          deleted_at: string | null
          deleted_by: string | null
          duracao_segundos: number
          empresa_operadora_id: string
          id: string
          numero_campanha: string | null
          objetivo: string | null
          status: string
          titulo: string
          updated_at: string
          updated_by: string | null
          version: number
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          codigo_campanha?: number | null
          codigo_publico?: string | null
          contrato_id: string
          created_at?: string
          created_by?: string | null
          data_fim: string
          data_inicio: string
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          duracao_segundos?: number
          empresa_operadora_id: string
          id?: string
          numero_campanha?: string | null
          objetivo?: string | null
          status?: string
          titulo: string
          updated_at?: string
          updated_by?: string | null
          version?: number
        }
        Update: {
          cliente_id?: string
          codigo_campanha?: number | null
          codigo_publico?: string | null
          contrato_id?: string
          created_at?: string
          created_by?: string | null
          data_fim?: string
          data_inicio?: string
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          duracao_segundos?: number
          empresa_operadora_id?: string
          id?: string
          numero_campanha?: string | null
          objetivo?: string | null
          status?: string
          titulo?: string
          updated_at?: string
          updated_by?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "campanhas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campanhas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "campanhas_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campanhas_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_contrato"
            referencedColumns: ["contrato_id"]
          },
          {
            foreignKeyName: "campanhas_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campanhas_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campanhas_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      catalogo_servicos: {
        Row: {
          ativo: boolean
          codigo_servico: string
          created_at: string
          descricao: string | null
          empresa_operadora_id: string
          id: string
          nome: string
          updated_at: string
          valor_tabela: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          codigo_servico: string
          created_at?: string
          descricao?: string | null
          empresa_operadora_id: string
          id?: string
          nome: string
          updated_at?: string
          valor_tabela: number
        }
        Update: {
          ativo?: boolean
          codigo_servico?: string
          created_at?: string
          descricao?: string | null
          empresa_operadora_id?: string
          id?: string
          nome?: string
          updated_at?: string
          valor_tabela?: number
        }
        Relationships: [
          {
            foreignKeyName: "catalogo_servicos_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      cliente_assets: {
        Row: {
          altura: number | null
          cliente_id: string
          created_at: string
          duracao: number | null
          empresa_operadora_id: string
          id: string
          largura: number | null
          mime_type: string | null
          moderacao_detalhes: Json | null
          moderacao_em: string | null
          moderacao_motivo: string | null
          moderacao_por: string | null
          moderacao_status: string
          nome: string
          object_url: string
          quadros: Json | null
          tags: string[] | null
          tamanho: number | null
          tipo: string
          updated_at: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          altura?: number | null
          cliente_id: string
          created_at?: string
          duracao?: number | null
          empresa_operadora_id: string
          id?: string
          largura?: number | null
          mime_type?: string | null
          moderacao_detalhes?: Json | null
          moderacao_em?: string | null
          moderacao_motivo?: string | null
          moderacao_por?: string | null
          moderacao_status?: string
          nome: string
          object_url: string
          quadros?: Json | null
          tags?: string[] | null
          tamanho?: number | null
          tipo: string
          updated_at?: string
          usuario_id?: string | null
        }
        Update: {
          altura?: number | null
          cliente_id?: string
          created_at?: string
          duracao?: number | null
          empresa_operadora_id?: string
          id?: string
          largura?: number | null
          mime_type?: string | null
          moderacao_detalhes?: Json | null
          moderacao_em?: string | null
          moderacao_motivo?: string | null
          moderacao_por?: string | null
          moderacao_status?: string
          nome?: string
          object_url?: string
          quadros?: Json | null
          tags?: string[] | null
          tamanho?: number | null
          tipo?: string
          updated_at?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cliente_assets_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cliente_assets_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "cliente_assets_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cliente_assets_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      cliente_midia_cota: {
        Row: {
          cliente_id: string
          criado_em: string
          gratis_usada: boolean
          primeira_playlist_id: string | null
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          criado_em?: string
          gratis_usada?: boolean
          primeira_playlist_id?: string | null
        }
        Update: {
          cliente_id?: string
          criado_em?: string
          gratis_usada?: boolean
          primeira_playlist_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cliente_midia_cota_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: true
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cliente_midia_cota_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: true
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
        ]
      }
      cliente_midias_liberadas: {
        Row: {
          cancelado_em: string | null
          cancelado_por: string | null
          cliente_id: string
          criado_em: string
          criado_por: string | null
          data_comemorativa: string | null
          empresa_operadora_id: string
          id: string
          mensagem_cliente: string
          motivo: string
          observacao: string | null
          quantidade: number
          usadas: number
          valor_proxima: number
        }
        ComputedFields: never
        Insert: {
          cancelado_em?: string | null
          cancelado_por?: string | null
          cliente_id: string
          criado_em?: string
          criado_por?: string | null
          data_comemorativa?: string | null
          empresa_operadora_id: string
          id?: string
          mensagem_cliente: string
          motivo: string
          observacao?: string | null
          quantidade: number
          usadas?: number
          valor_proxima: number
        }
        Update: {
          cancelado_em?: string | null
          cancelado_por?: string | null
          cliente_id?: string
          criado_em?: string
          criado_por?: string | null
          data_comemorativa?: string | null
          empresa_operadora_id?: string
          id?: string
          mensagem_cliente?: string
          motivo?: string
          observacao?: string | null
          quantidade?: number
          usadas?: number
          valor_proxima?: number
        }
        Relationships: [
          {
            foreignKeyName: "cliente_midias_liberadas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cliente_midias_liberadas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
        ]
      }
      cliente_playlist_itens: {
        Row: {
          asset_id: string | null
          biblioteca_media_id: string | null
          cobranca_id: string | null
          created_at: string
          duracao_segundos: number | null
          id: string
          liberacao_id: string | null
          ordem: number
          origem: string | null
          playlist_id: string
        }
        ComputedFields: never
        Insert: {
          asset_id?: string | null
          biblioteca_media_id?: string | null
          cobranca_id?: string | null
          created_at?: string
          duracao_segundos?: number | null
          id?: string
          liberacao_id?: string | null
          ordem?: number
          origem?: string | null
          playlist_id: string
        }
        Update: {
          asset_id?: string | null
          biblioteca_media_id?: string | null
          cobranca_id?: string | null
          created_at?: string
          duracao_segundos?: number | null
          id?: string
          liberacao_id?: string | null
          ordem?: number
          origem?: string | null
          playlist_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cliente_playlist_itens_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "cliente_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cliente_playlist_itens_biblioteca_media_id_fkey"
            columns: ["biblioteca_media_id"]
            isOneToOne: false
            referencedRelation: "media"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cliente_playlist_itens_cobranca_id_fkey"
            columns: ["cobranca_id"]
            isOneToOne: true
            referencedRelation: "contas_receber"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cliente_playlist_itens_cobranca_id_fkey"
            columns: ["cobranca_id"]
            isOneToOne: true
            referencedRelation: "dw_fact_receita"
            referencedColumns: ["conta_receber_id"]
          },
          {
            foreignKeyName: "cliente_playlist_itens_cobranca_id_fkey"
            columns: ["cobranca_id"]
            isOneToOne: true
            referencedRelation: "vw_cobranca_completa"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cliente_playlist_itens_playlist_id_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists_cliente"
            referencedColumns: ["id"]
          },
        ]
      }
      cliente_playlist_pontos: {
        Row: {
          created_at: string
          id: string
          playlist_id: string
          ponto_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          playlist_id: string
          ponto_id: string
        }
        Update: {
          created_at?: string
          id?: string
          playlist_id?: string
          ponto_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cliente_playlist_pontos_playlist_id_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists_cliente"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cliente_playlist_pontos_ponto_id_fkey"
            columns: ["ponto_id"]
            isOneToOne: false
            referencedRelation: "pontos"
            referencedColumns: ["id"]
          },
        ]
      }
      cliente_pontos: {
        Row: {
          cliente_id: string
          created_at: string
          empresa_operadora_id: string
          id: string
          origem: string
          ponto_id: string
          selecionado_por: string | null
          telas: string[] | null
          updated_at: string
          valor_calculado: number | null
          version: number
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          created_at?: string
          empresa_operadora_id: string
          id?: string
          origem?: string
          ponto_id: string
          selecionado_por?: string | null
          telas?: string[] | null
          updated_at?: string
          valor_calculado?: number | null
          version?: number
        }
        Update: {
          cliente_id?: string
          created_at?: string
          empresa_operadora_id?: string
          id?: string
          origem?: string
          ponto_id?: string
          selecionado_por?: string | null
          telas?: string[] | null
          updated_at?: string
          valor_calculado?: number | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "cliente_pontos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cliente_pontos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "cliente_pontos_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cliente_pontos_ponto_id_fkey"
            columns: ["ponto_id"]
            isOneToOne: false
            referencedRelation: "pontos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cliente_pontos_selecionado_por_fkey"
            columns: ["selecionado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      cliente_preco_midia: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          cliente_id: string
          empresa_operadora_id: string
          motivo: string | null
          valor: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          cliente_id: string
          empresa_operadora_id: string
          motivo?: string | null
          valor: number
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          cliente_id?: string
          empresa_operadora_id?: string
          motivo?: string | null
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "cliente_preco_midia_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: true
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cliente_preco_midia_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: true
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
        ]
      }
      clientes: {
        Row: {
          bloqueado_em: string | null
          bloqueio_financeiro: boolean
          bloqueio_motivo: string | null
          brand_cor_primaria: string | null
          brand_cor_secundaria: string | null
          brand_fonte_primaria: string | null
          brand_fonte_secundaria: string | null
          brand_logo_url: string | null
          codigo_cliente: number
          codigo_publico: string | null
          created_at: string
          created_by: string | null
          delete_reason: string | null
          deleted_at: string | null
          deleted_by: string | null
          empresa_operadora_id: string
          exibir_publicamente: boolean
          id: string
          modalidade: string | null
          representante_id: string | null
          status: string
          updated_at: string
          updated_by: string | null
          version: number
        }
        ComputedFields: never
        Insert: {
          bloqueado_em?: string | null
          bloqueio_financeiro?: boolean
          bloqueio_motivo?: string | null
          brand_cor_primaria?: string | null
          brand_cor_secundaria?: string | null
          brand_fonte_primaria?: string | null
          brand_fonte_secundaria?: string | null
          brand_logo_url?: string | null
          codigo_cliente: number
          codigo_publico?: string | null
          created_at?: string
          created_by?: string | null
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          empresa_operadora_id: string
          exibir_publicamente?: boolean
          id?: string
          modalidade?: string | null
          representante_id?: string | null
          status?: string
          updated_at?: string
          updated_by?: string | null
          version?: number
        }
        Update: {
          bloqueado_em?: string | null
          bloqueio_financeiro?: boolean
          bloqueio_motivo?: string | null
          brand_cor_primaria?: string | null
          brand_cor_secundaria?: string | null
          brand_fonte_primaria?: string | null
          brand_fonte_secundaria?: string | null
          brand_logo_url?: string | null
          codigo_cliente?: number
          codigo_publico?: string | null
          created_at?: string
          created_by?: string | null
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          empresa_operadora_id?: string
          exibir_publicamente?: boolean
          id?: string
          modalidade?: string | null
          representante_id?: string | null
          status?: string
          updated_at?: string
          updated_by?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "clientes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clientes_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clientes_representante_id_fkey"
            columns: ["representante_id"]
            isOneToOne: false
            referencedRelation: "representantes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clientes_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      cobrancas: {
        Row: {
          comprovante_url: string | null
          created_at: string
          created_by: string | null
          data_pagamento: string | null
          data_vencimento: string
          desconto_aplicado: number | null
          empresa_operadora_id: string
          financeiro_lancamento_id: string
          forma_pagamento: string
          id: string
          juros_multa: number | null
          link_boleto_pix: string | null
          numero_parcela: number
          status_pagamento: string
          total_parcelas: number
          updated_at: string
          updated_by: string | null
          valor_parcela: number
        }
        ComputedFields: never
        Insert: {
          comprovante_url?: string | null
          created_at?: string
          created_by?: string | null
          data_pagamento?: string | null
          data_vencimento: string
          desconto_aplicado?: number | null
          empresa_operadora_id: string
          financeiro_lancamento_id: string
          forma_pagamento: string
          id?: string
          juros_multa?: number | null
          link_boleto_pix?: string | null
          numero_parcela: number
          status_pagamento?: string
          total_parcelas: number
          updated_at?: string
          updated_by?: string | null
          valor_parcela: number
        }
        Update: {
          comprovante_url?: string | null
          created_at?: string
          created_by?: string | null
          data_pagamento?: string | null
          data_vencimento?: string
          desconto_aplicado?: number | null
          empresa_operadora_id?: string
          financeiro_lancamento_id?: string
          forma_pagamento?: string
          id?: string
          juros_multa?: number | null
          link_boleto_pix?: string | null
          numero_parcela?: number
          status_pagamento?: string
          total_parcelas?: number
          updated_at?: string
          updated_by?: string | null
          valor_parcela?: number
        }
        Relationships: [
          {
            foreignKeyName: "cobrancas_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cobrancas_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cobrancas_financeiro_lancamento_id_fkey"
            columns: ["financeiro_lancamento_id"]
            isOneToOne: false
            referencedRelation: "financeiro_lancamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cobrancas_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      comissoes: {
        Row: {
          codigo_publico: string | null
          conta_receber_id: string | null
          contrato_id: string
          created_at: string
          data_liberacao: string | null
          data_pagamento: string | null
          empresa_operadora_id: string | null
          id: string
          porcentagem: number
          status: string
          valor_base: number
          valor_comissao: number
          vendedor_id: string | null
        }
        ComputedFields: never
        Insert: {
          codigo_publico?: string | null
          conta_receber_id?: string | null
          contrato_id: string
          created_at?: string
          data_liberacao?: string | null
          data_pagamento?: string | null
          empresa_operadora_id?: string | null
          id?: string
          porcentagem?: number
          status?: string
          valor_base?: number
          valor_comissao: number
          vendedor_id?: string | null
        }
        Update: {
          codigo_publico?: string | null
          conta_receber_id?: string | null
          contrato_id?: string
          created_at?: string
          data_liberacao?: string | null
          data_pagamento?: string | null
          empresa_operadora_id?: string | null
          id?: string
          porcentagem?: number
          status?: string
          valor_base?: number
          valor_comissao?: number
          vendedor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "comissoes_conta_receber_id_fkey"
            columns: ["conta_receber_id"]
            isOneToOne: false
            referencedRelation: "contas_receber"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comissoes_conta_receber_id_fkey"
            columns: ["conta_receber_id"]
            isOneToOne: false
            referencedRelation: "dw_fact_receita"
            referencedColumns: ["conta_receber_id"]
          },
          {
            foreignKeyName: "comissoes_conta_receber_id_fkey"
            columns: ["conta_receber_id"]
            isOneToOne: false
            referencedRelation: "vw_cobranca_completa"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comissoes_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comissoes_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_contrato"
            referencedColumns: ["contrato_id"]
          },
          {
            foreignKeyName: "comissoes_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comissoes_vendedor_id_fkey"
            columns: ["vendedor_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      comissoes_representantes: {
        Row: {
          cobranca_id: string | null
          contrato_id: string
          created_at: string
          created_by: string | null
          data_pagamento: string | null
          empresa_operadora_id: string
          id: string
          observacoes: string | null
          porcentagem_aplicada: number
          representante_id: string
          status: string
          updated_at: string
          updated_by: string | null
          valor_base: number
          valor_comissao: number
        }
        ComputedFields: never
        Insert: {
          cobranca_id?: string | null
          contrato_id: string
          created_at?: string
          created_by?: string | null
          data_pagamento?: string | null
          empresa_operadora_id: string
          id?: string
          observacoes?: string | null
          porcentagem_aplicada: number
          representante_id: string
          status?: string
          updated_at?: string
          updated_by?: string | null
          valor_base: number
          valor_comissao: number
        }
        Update: {
          cobranca_id?: string | null
          contrato_id?: string
          created_at?: string
          created_by?: string | null
          data_pagamento?: string | null
          empresa_operadora_id?: string
          id?: string
          observacoes?: string | null
          porcentagem_aplicada?: number
          representante_id?: string
          status?: string
          updated_at?: string
          updated_by?: string | null
          valor_base?: number
          valor_comissao?: number
        }
        Relationships: [
          {
            foreignKeyName: "comissoes_representantes_cobranca_id_fkey"
            columns: ["cobranca_id"]
            isOneToOne: false
            referencedRelation: "cobrancas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comissoes_representantes_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comissoes_representantes_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_contrato"
            referencedColumns: ["contrato_id"]
          },
          {
            foreignKeyName: "comissoes_representantes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comissoes_representantes_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comissoes_representantes_representante_id_fkey"
            columns: ["representante_id"]
            isOneToOne: false
            referencedRelation: "representantes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comissoes_representantes_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      comunicacao_eventos_catalogo: {
        Row: {
          ativo: boolean
          backoff_segundos: number
          canais_habilitados: string[]
          created_at: string
          descricao: string | null
          domain: string
          event_name: string
          id: string
          max_tentativas: number
          payload_schema: NonNullable<Json>
          prioridade: string
          template_key_padrao: string | null
          tenant_scope: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          backoff_segundos?: number
          canais_habilitados?: string[]
          created_at?: string
          descricao?: string | null
          domain: string
          event_name: string
          id?: string
          max_tentativas?: number
          payload_schema?: NonNullable<Json>
          prioridade?: string
          template_key_padrao?: string | null
          tenant_scope?: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          backoff_segundos?: number
          canais_habilitados?: string[]
          created_at?: string
          descricao?: string | null
          domain?: string
          event_name?: string
          id?: string
          max_tentativas?: number
          payload_schema?: NonNullable<Json>
          prioridade?: string
          template_key_padrao?: string | null
          tenant_scope?: string
          updated_at?: string
        }
        Relationships: []
      }
      comunicacao_preferencias: {
        Row: {
          canal: string
          empresa_operadora_id: string | null
          event_name: string
          habilitado: boolean
          id: string
          pode_desabilitar: boolean
          updated_at: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          canal: string
          empresa_operadora_id?: string | null
          event_name: string
          habilitado?: boolean
          id?: string
          pode_desabilitar?: boolean
          updated_at?: string
          usuario_id: string
        }
        Update: {
          canal?: string
          empresa_operadora_id?: string | null
          event_name?: string
          habilitado?: boolean
          id?: string
          pode_desabilitar?: boolean
          updated_at?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comunicacao_preferencias_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      comunicacao_templates: {
        Row: {
          assunto: string
          canal: string
          corpo: string
          created_at: string
          criado_por: string | null
          empresa_operadora_id: string | null
          event_name: string | null
          id: string
          status: string
          template_key: string
          updated_at: string
          variaveis: string[]
          versao: number
        }
        ComputedFields: never
        Insert: {
          assunto?: string
          canal: string
          corpo: string
          created_at?: string
          criado_por?: string | null
          empresa_operadora_id?: string | null
          event_name?: string | null
          id?: string
          status?: string
          template_key: string
          updated_at?: string
          variaveis?: string[]
          versao?: number
        }
        Update: {
          assunto?: string
          canal?: string
          corpo?: string
          created_at?: string
          criado_por?: string | null
          empresa_operadora_id?: string | null
          event_name?: string | null
          id?: string
          status?: string
          template_key?: string
          updated_at?: string
          variaveis?: string[]
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "comunicacao_templates_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comunicacao_templates_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      conciliacoes: {
        Row: {
          cobranca_id: string | null
          created_at: string
          data_extrato: string
          empresa_operadora_id: string
          id: string
          status: string
          valor_extrato: number
        }
        ComputedFields: never
        Insert: {
          cobranca_id?: string | null
          created_at?: string
          data_extrato: string
          empresa_operadora_id: string
          id?: string
          status?: string
          valor_extrato: number
        }
        Update: {
          cobranca_id?: string | null
          created_at?: string
          data_extrato?: string
          empresa_operadora_id?: string
          id?: string
          status?: string
          valor_extrato?: number
        }
        Relationships: [
          {
            foreignKeyName: "conciliacoes_cobranca_id_fkey"
            columns: ["cobranca_id"]
            isOneToOne: false
            referencedRelation: "cobrancas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conciliacoes_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      configuracoes_empresa: {
        Row: {
          aliquota_imposto_padrao: number | null
          created_at: string
          created_by: string | null
          dados_bancarios_pix: Json | null
          dias_validade_proposta_padrao: number | null
          empresa_operadora_id: string
          id: string
          logo_pdf_url: string | null
          rodape_pdf_contratos: string | null
          termos_contratuais_padrao: string | null
          updated_at: string
          updated_by: string | null
          version: number
        }
        ComputedFields: never
        Insert: {
          aliquota_imposto_padrao?: number | null
          created_at?: string
          created_by?: string | null
          dados_bancarios_pix?: Json | null
          dias_validade_proposta_padrao?: number | null
          empresa_operadora_id: string
          id?: string
          logo_pdf_url?: string | null
          rodape_pdf_contratos?: string | null
          termos_contratuais_padrao?: string | null
          updated_at?: string
          updated_by?: string | null
          version?: number
        }
        Update: {
          aliquota_imposto_padrao?: number | null
          created_at?: string
          created_by?: string | null
          dados_bancarios_pix?: Json | null
          dias_validade_proposta_padrao?: number | null
          empresa_operadora_id?: string
          id?: string
          logo_pdf_url?: string | null
          rodape_pdf_contratos?: string | null
          termos_contratuais_padrao?: string | null
          updated_at?: string
          updated_by?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "configuracoes_empresa_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: true
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      contas_receber: {
        Row: {
          billing_origin_type: string | null
          cliente_id: string | null
          codigo_operacional: string
          competencia_date: string | null
          contrato_id: string | null
          created_at: string
          currency: string
          data_recebimento: string | null
          data_vencimento: string
          empresa_operadora_id: string | null
          expansao_id: string | null
          gerada_automaticamente: boolean
          id: string
          idempotency_key: string | null
          inter_codigo_solicitacao: string | null
          inter_lock_timestamp: string | null
          inter_nosso_numero: string | null
          inter_pix_copia_e_cola: string | null
          inter_pix_e2e_id: string | null
          inter_pix_horario: string | null
          inter_pix_location: string | null
          inter_pix_lock_timestamp: string | null
          inter_pix_status: string | null
          inter_pix_txid: string | null
          inter_pix_valor_recebido: number | null
          inter_seu_numero: string | null
          inter_status: string | null
          inter_txid: string | null
          issue_date: string | null
          metodo_cobranca: string | null
          metodos_gateway: string[] | null
          notes: string | null
          numero_documento: string | null
          numero_parcela: number
          payment_date: string | null
          public_enabled: boolean | null
          public_identifier: string
          public_token: string | null
          recorrencia: string | null
          saldo: number | null
          situacao_cobranca: string
          status: string
          total_parcelas: number
          updated_at: string
          valor: number
          valor_pago: number
        }
        ComputedFields: never
        Insert: {
          billing_origin_type?: string | null
          cliente_id?: string | null
          codigo_operacional: string
          competencia_date?: string | null
          contrato_id?: string | null
          created_at?: string
          currency?: string
          data_recebimento?: string | null
          data_vencimento: string
          empresa_operadora_id?: string | null
          expansao_id?: string | null
          gerada_automaticamente?: boolean
          id?: string
          idempotency_key?: string | null
          inter_codigo_solicitacao?: string | null
          inter_lock_timestamp?: string | null
          inter_nosso_numero?: string | null
          inter_pix_copia_e_cola?: string | null
          inter_pix_e2e_id?: string | null
          inter_pix_horario?: string | null
          inter_pix_location?: string | null
          inter_pix_lock_timestamp?: string | null
          inter_pix_status?: string | null
          inter_pix_txid?: string | null
          inter_pix_valor_recebido?: number | null
          inter_seu_numero?: string | null
          inter_status?: string | null
          inter_txid?: string | null
          issue_date?: string | null
          metodo_cobranca?: string | null
          metodos_gateway?: string[] | null
          notes?: string | null
          numero_documento?: string | null
          numero_parcela?: number
          payment_date?: string | null
          public_enabled?: boolean | null
          public_identifier: string
          public_token?: string | null
          recorrencia?: string | null
          saldo?: number | null
          situacao_cobranca?: string
          status?: string
          total_parcelas?: number
          updated_at?: string
          valor: number
          valor_pago?: number
        }
        Update: {
          billing_origin_type?: string | null
          cliente_id?: string | null
          codigo_operacional?: string
          competencia_date?: string | null
          contrato_id?: string | null
          created_at?: string
          currency?: string
          data_recebimento?: string | null
          data_vencimento?: string
          empresa_operadora_id?: string | null
          expansao_id?: string | null
          gerada_automaticamente?: boolean
          id?: string
          idempotency_key?: string | null
          inter_codigo_solicitacao?: string | null
          inter_lock_timestamp?: string | null
          inter_nosso_numero?: string | null
          inter_pix_copia_e_cola?: string | null
          inter_pix_e2e_id?: string | null
          inter_pix_horario?: string | null
          inter_pix_location?: string | null
          inter_pix_lock_timestamp?: string | null
          inter_pix_status?: string | null
          inter_pix_txid?: string | null
          inter_pix_valor_recebido?: number | null
          inter_seu_numero?: string | null
          inter_status?: string | null
          inter_txid?: string | null
          issue_date?: string | null
          metodo_cobranca?: string | null
          metodos_gateway?: string[] | null
          notes?: string | null
          numero_documento?: string | null
          numero_parcela?: number
          payment_date?: string | null
          public_enabled?: boolean | null
          public_identifier?: string
          public_token?: string | null
          recorrencia?: string | null
          saldo?: number | null
          situacao_cobranca?: string
          status?: string
          total_parcelas?: number
          updated_at?: string
          valor?: number
          valor_pago?: number
        }
        Relationships: [
          {
            foreignKeyName: "contas_receber_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "contas_receber_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_contrato"
            referencedColumns: ["contrato_id"]
          },
          {
            foreignKeyName: "contas_receber_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_expansao_id_fkey"
            columns: ["expansao_id"]
            isOneToOne: false
            referencedRelation: "expansoes"
            referencedColumns: ["id"]
          },
        ]
      }
      contas_receber_emissoes_antigas: {
        Row: {
          conta_receber_id: string
          data_vencimento: string | null
          id: string
          identificador: string
          retirado_em: string
          tipo: string
          valor: number | null
        }
        ComputedFields: never
        Insert: {
          conta_receber_id: string
          data_vencimento?: string | null
          id?: string
          identificador: string
          retirado_em?: string
          tipo: string
          valor?: number | null
        }
        Update: {
          conta_receber_id?: string
          data_vencimento?: string | null
          id?: string
          identificador?: string
          retirado_em?: string
          tipo?: string
          valor?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "contas_receber_emissoes_antigas_conta_receber_id_fkey"
            columns: ["conta_receber_id"]
            isOneToOne: false
            referencedRelation: "contas_receber"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_emissoes_antigas_conta_receber_id_fkey"
            columns: ["conta_receber_id"]
            isOneToOne: false
            referencedRelation: "dw_fact_receita"
            referencedColumns: ["conta_receber_id"]
          },
          {
            foreignKeyName: "contas_receber_emissoes_antigas_conta_receber_id_fkey"
            columns: ["conta_receber_id"]
            isOneToOne: false
            referencedRelation: "vw_cobranca_completa"
            referencedColumns: ["id"]
          },
        ]
      }
      contatos: {
        Row: {
          cargo: string
          created_at: string
          created_by: string | null
          email: string
          empresa_id: string
          id: string
          is_principal: boolean
          nome: string
          telefone: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          cargo: string
          created_at?: string
          created_by?: string | null
          email: string
          empresa_id: string
          id?: string
          is_principal?: boolean
          nome: string
          telefone: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          cargo?: string
          created_at?: string
          created_by?: string | null
          email?: string
          empresa_id?: string
          id?: string
          is_principal?: boolean
          nome?: string
          telefone?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contatos_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contatos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contatos_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      content_news_categories: {
        Row: {
          ativo: boolean
          created_at: string
          descricao: string | null
          empresa_operadora_id: string
          id: string
          nome: string
          ordem: number
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          empresa_operadora_id: string
          id?: string
          nome: string
          ordem?: number
          slug: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          empresa_operadora_id?: string
          id?: string
          nome?: string
          ordem?: number
          slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_news_categories_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      content_news_items: {
        Row: {
          article_url: string | null
          autor: string | null
          categoria: string | null
          category_id: string | null
          content_hash: string
          created_at: string
          display_count: number
          empresa_operadora_id: string | null
          expires_at: string | null
          external_guid: string | null
          fetched_at: string
          id: string
          image_checked_at: string | null
          image_credit: string | null
          image_url: string | null
          is_active: boolean
          last_displayed_at: string | null
          licenca: string | null
          published_at: string | null
          rotation_position: number
          source_id: string | null
          source_name: string
          source_url: string | null
          status: string
          summary: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          article_url?: string | null
          autor?: string | null
          categoria?: string | null
          category_id?: string | null
          content_hash: string
          created_at?: string
          display_count?: number
          empresa_operadora_id?: string | null
          expires_at?: string | null
          external_guid?: string | null
          fetched_at?: string
          id?: string
          image_checked_at?: string | null
          image_credit?: string | null
          image_url?: string | null
          is_active?: boolean
          last_displayed_at?: string | null
          licenca?: string | null
          published_at?: string | null
          rotation_position?: number
          source_id?: string | null
          source_name?: string
          source_url?: string | null
          status?: string
          summary?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          article_url?: string | null
          autor?: string | null
          categoria?: string | null
          category_id?: string | null
          content_hash?: string
          created_at?: string
          display_count?: number
          empresa_operadora_id?: string | null
          expires_at?: string | null
          external_guid?: string | null
          fetched_at?: string
          id?: string
          image_checked_at?: string | null
          image_credit?: string | null
          image_url?: string | null
          is_active?: boolean
          last_displayed_at?: string | null
          licenca?: string | null
          published_at?: string | null
          rotation_position?: number
          source_id?: string | null
          source_name?: string
          source_url?: string | null
          status?: string
          summary?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_news_items_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "content_news_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_news_items_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_news_items_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "content_news_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      content_news_sources: {
        Row: {
          ativo: boolean
          categoria: string | null
          category_id: string | null
          created_at: string
          created_by: string | null
          empresa_operadora_id: string | null
          etag: string | null
          fetch_interval_minutes: number
          health: string | null
          id: string
          imagem: string
          last_fetch_at: string | null
          last_fetch_error: string | null
          last_fetch_items: number | null
          last_modified: string | null
          last_success_at: string | null
          licenca: string | null
          max_items: number
          nome: string
          slug: string | null
          tipo: string
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          categoria?: string | null
          category_id?: string | null
          created_at?: string
          created_by?: string | null
          empresa_operadora_id?: string | null
          etag?: string | null
          fetch_interval_minutes?: number
          health?: string | null
          id?: string
          imagem?: string
          last_fetch_at?: string | null
          last_fetch_error?: string | null
          last_fetch_items?: number | null
          last_modified?: string | null
          last_success_at?: string | null
          licenca?: string | null
          max_items?: number
          nome: string
          slug?: string | null
          tipo?: string
          updated_at?: string
          url: string
        }
        Update: {
          ativo?: boolean
          categoria?: string | null
          category_id?: string | null
          created_at?: string
          created_by?: string | null
          empresa_operadora_id?: string | null
          etag?: string | null
          fetch_interval_minutes?: number
          health?: string | null
          id?: string
          imagem?: string
          last_fetch_at?: string | null
          last_fetch_error?: string | null
          last_fetch_items?: number | null
          last_modified?: string | null
          last_success_at?: string | null
          licenca?: string | null
          max_items?: number
          nome?: string
          slug?: string | null
          tipo?: string
          updated_at?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_news_sources_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "content_news_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_news_sources_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      content_sports_competitions: {
        Row: {
          ativo: boolean
          cobertura: string | null
          codigo: string | null
          created_at: string
          empresa_operadora_id: string | null
          external_id: string | null
          fixtures_count: number
          fontes: NonNullable<Json>
          fundo_com_titulo: boolean
          fundo_h_url: string | null
          fundo_v_url: string | null
          fuso: string | null
          id: string
          last_sync_at: string | null
          last_sync_error: string | null
          logo_url: string | null
          nome: string
          ordem: number
          pais: string | null
          slug: string
          source: string
          temporada: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          cobertura?: string | null
          codigo?: string | null
          created_at?: string
          empresa_operadora_id?: string | null
          external_id?: string | null
          fixtures_count?: number
          fontes?: NonNullable<Json>
          fundo_com_titulo?: boolean
          fundo_h_url?: string | null
          fundo_v_url?: string | null
          fuso?: string | null
          id?: string
          last_sync_at?: string | null
          last_sync_error?: string | null
          logo_url?: string | null
          nome: string
          ordem?: number
          pais?: string | null
          slug: string
          source?: string
          temporada?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          cobertura?: string | null
          codigo?: string | null
          created_at?: string
          empresa_operadora_id?: string | null
          external_id?: string | null
          fixtures_count?: number
          fontes?: NonNullable<Json>
          fundo_com_titulo?: boolean
          fundo_h_url?: string | null
          fundo_v_url?: string | null
          fuso?: string | null
          id?: string
          last_sync_at?: string | null
          last_sync_error?: string | null
          logo_url?: string | null
          nome?: string
          ordem?: number
          pais?: string | null
          slug?: string
          source?: string
          temporada?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_sports_competitions_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      content_sports_events: {
        Row: {
          antes: Json | null
          at: string
          competicao: string
          depois: Json | null
          id: string
          match_key: string
          run_id: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          antes?: Json | null
          at?: string
          competicao: string
          depois?: Json | null
          id?: string
          match_key: string
          run_id?: string | null
          tipo: string
        }
        Update: {
          antes?: Json | null
          at?: string
          competicao?: string
          depois?: Json | null
          id?: string
          match_key?: string
          run_id?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_sports_events_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "content_sports_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      content_sports_fixtures: {
        Row: {
          away_score: number | null
          away_team_id: string | null
          away_team_logo: string | null
          away_team_name: string
          away_team_source: string | null
          collected_at: string | null
          competition_code: string | null
          competition_id: string
          confidence: string | null
          created_at: string
          empresa_operadora_id: string | null
          evidence: Json | null
          external_fixture_id: string | null
          home_score: number | null
          home_team_id: string | null
          home_team_logo: string | null
          home_team_name: string
          home_team_source: string | null
          id: string
          kickoff_brasilia: string | null
          kickoff_utc: string | null
          match_date: string | null
          match_key: string | null
          parser_version: string | null
          published: boolean
          published_at: string | null
          raw_status: string | null
          reject_reason: string | null
          rodada: string | null
          row_hash: string | null
          scheduled_date: string | null
          source: string
          source_timezone: string | null
          source_updated_at: string | null
          source_url: string | null
          source_version: string | null
          status: string
          status_display: string | null
          temporada: string | null
          time_known: boolean
          updated_at: string
          validated_at: string | null
          validation_source: string | null
          validation_state: string | null
          validation_url: string | null
          validation_version: string | null
          venue: string | null
        }
        ComputedFields: never
        Insert: {
          away_score?: number | null
          away_team_id?: string | null
          away_team_logo?: string | null
          away_team_name?: string
          away_team_source?: string | null
          collected_at?: string | null
          competition_code?: string | null
          competition_id: string
          confidence?: string | null
          created_at?: string
          empresa_operadora_id?: string | null
          evidence?: Json | null
          external_fixture_id?: string | null
          home_score?: number | null
          home_team_id?: string | null
          home_team_logo?: string | null
          home_team_name?: string
          home_team_source?: string | null
          id?: string
          kickoff_brasilia?: never
          kickoff_utc?: string | null
          match_date?: string | null
          match_key?: string | null
          parser_version?: string | null
          published?: boolean
          published_at?: string | null
          raw_status?: string | null
          reject_reason?: string | null
          rodada?: string | null
          row_hash?: string | null
          scheduled_date?: string | null
          source?: string
          source_timezone?: string | null
          source_updated_at?: string | null
          source_url?: string | null
          source_version?: string | null
          status?: string
          status_display?: string | null
          temporada?: string | null
          time_known?: boolean
          updated_at?: string
          validated_at?: string | null
          validation_source?: string | null
          validation_state?: string | null
          validation_url?: string | null
          validation_version?: string | null
          venue?: string | null
        }
        Update: {
          away_score?: number | null
          away_team_id?: string | null
          away_team_logo?: string | null
          away_team_name?: string
          away_team_source?: string | null
          collected_at?: string | null
          competition_code?: string | null
          competition_id?: string
          confidence?: string | null
          created_at?: string
          empresa_operadora_id?: string | null
          evidence?: Json | null
          external_fixture_id?: string | null
          home_score?: number | null
          home_team_id?: string | null
          home_team_logo?: string | null
          home_team_name?: string
          home_team_source?: string | null
          id?: string
          kickoff_brasilia?: never
          kickoff_utc?: string | null
          match_date?: string | null
          match_key?: string | null
          parser_version?: string | null
          published?: boolean
          published_at?: string | null
          raw_status?: string | null
          reject_reason?: string | null
          rodada?: string | null
          row_hash?: string | null
          scheduled_date?: string | null
          source?: string
          source_timezone?: string | null
          source_updated_at?: string | null
          source_url?: string | null
          source_version?: string | null
          status?: string
          status_display?: string | null
          temporada?: string | null
          time_known?: boolean
          updated_at?: string
          validated_at?: string | null
          validation_source?: string | null
          validation_state?: string | null
          validation_url?: string | null
          validation_version?: string | null
          venue?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "content_sports_fixtures_competition_id_fkey"
            columns: ["competition_id"]
            isOneToOne: false
            referencedRelation: "content_sports_competitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_sports_fixtures_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      content_sports_runs: {
        Row: {
          detalhes: NonNullable<Json>
          finished_at: string | null
          id: string
          modo: string | null
          publicou_mudancas: boolean
          started_at: string
          status: string
          trigger: string
        }
        ComputedFields: never
        Insert: {
          detalhes?: NonNullable<Json>
          finished_at?: string | null
          id?: string
          modo?: string | null
          publicou_mudancas?: boolean
          started_at?: string
          status?: string
          trigger?: string
        }
        Update: {
          detalhes?: NonNullable<Json>
          finished_at?: string | null
          id?: string
          modo?: string | null
          publicou_mudancas?: boolean
          started_at?: string
          status?: string
          trigger?: string
        }
        Relationships: []
      }
      content_sports_snapshots: {
        Row: {
          competicao: string
          fonte: string
          id: string
          lido_em: string
          payload: NonNullable<Json>
          payload_hash: string
          publicado_em: string | null
          total: number
          url: string
          versao: string
        }
        ComputedFields: never
        Insert: {
          competicao: string
          fonte: string
          id?: string
          lido_em?: string
          payload: NonNullable<Json>
          payload_hash: string
          publicado_em?: string | null
          total: number
          url: string
          versao: string
        }
        Update: {
          competicao?: string
          fonte?: string
          id?: string
          lido_em?: string
          payload?: NonNullable<Json>
          payload_hash?: string
          publicado_em?: string | null
          total?: number
          url?: string
          versao?: string
        }
        Relationships: []
      }
      content_sports_source_health: {
        Row: {
          competicao: string
          failure_reason: string | null
          fonte: string
          last_etag: string | null
          last_failure_at: string | null
          last_success_at: string | null
          last_version: string | null
          records_accepted: number
          records_changed: number
          records_received: number
          records_rejected: number
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          competicao: string
          failure_reason?: string | null
          fonte: string
          last_etag?: string | null
          last_failure_at?: string | null
          last_success_at?: string | null
          last_version?: string | null
          records_accepted?: number
          records_changed?: number
          records_received?: number
          records_rejected?: number
          status: string
          updated_at?: string
        }
        Update: {
          competicao?: string
          failure_reason?: string | null
          fonte?: string
          last_etag?: string | null
          last_failure_at?: string | null
          last_success_at?: string | null
          last_version?: string | null
          records_accepted?: number
          records_changed?: number
          records_received?: number
          records_rejected?: number
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      content_sports_teams: {
        Row: {
          arquivo: string
          arquivo_candidato: string | null
          arquivo_sha1: string | null
          artigo: string
          atualizado_em: string
          escudo_url: string | null
          nome: string
          pendente_revisao: boolean
          verificado_em: string | null
          wiki_host: string
          wikidata_qid: string | null
        }
        ComputedFields: never
        Insert: {
          arquivo: string
          arquivo_candidato?: string | null
          arquivo_sha1?: string | null
          artigo: string
          atualizado_em?: string
          escudo_url?: string | null
          nome: string
          pendente_revisao?: boolean
          verificado_em?: string | null
          wiki_host: string
          wikidata_qid?: string | null
        }
        Update: {
          arquivo?: string
          arquivo_candidato?: string | null
          arquivo_sha1?: string | null
          artigo?: string
          atualizado_em?: string
          escudo_url?: string | null
          nome?: string
          pendente_revisao?: boolean
          verificado_em?: string | null
          wiki_host?: string
          wikidata_qid?: string | null
        }
        Relationships: []
      }
      contrato_assinatura_empresa: {
        Row: {
          assinado_em: string
          contrato_id: string
          empresa_operadora_id: string
          imagem_data_url: string | null
          metodo: string
          signatario_nome: string
          user_agent: string | null
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          assinado_em?: string
          contrato_id: string
          empresa_operadora_id: string
          imagem_data_url?: string | null
          metodo: string
          signatario_nome: string
          user_agent?: string | null
          usuario_id: string
        }
        Update: {
          assinado_em?: string
          contrato_id?: string
          empresa_operadora_id?: string
          imagem_data_url?: string | null
          metodo?: string
          signatario_nome?: string
          user_agent?: string | null
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contrato_assinatura_empresa_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: true
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contrato_assinatura_empresa_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: true
            referencedRelation: "dw_dim_contrato"
            referencedColumns: ["contrato_id"]
          },
        ]
      }
      contrato_auditoria: {
        Row: {
          contrato_id: string
          created_at: string
          detalhes: Json | null
          evento: string
          id: string
          tipo_contrato: string | null
          usuario_id: string | null
          versao: number | null
        }
        ComputedFields: never
        Insert: {
          contrato_id: string
          created_at?: string
          detalhes?: Json | null
          evento: string
          id?: string
          tipo_contrato?: string | null
          usuario_id?: string | null
          versao?: number | null
        }
        Update: {
          contrato_id?: string
          created_at?: string
          detalhes?: Json | null
          evento?: string
          id?: string
          tipo_contrato?: string | null
          usuario_id?: string | null
          versao?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "contrato_auditoria_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contrato_auditoria_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_contrato"
            referencedColumns: ["contrato_id"]
          },
          {
            foreignKeyName: "contrato_auditoria_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      contrato_estabelecimentos: {
        Row: {
          ativo: boolean
          contrato_id: string
          created_at: string
          created_by: string | null
          desconto: number | null
          expansao_id: string | null
          id: string
          observacoes: string | null
          periodicidade: string | null
          ponto_id: string | null
          quantidade_telas: number
          subtotal: number | null
          unidade_id: string | null
          valor_tabela: number | null
          valor_unitario: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          contrato_id: string
          created_at?: string
          created_by?: string | null
          desconto?: number | null
          expansao_id?: string | null
          id?: string
          observacoes?: string | null
          periodicidade?: string | null
          ponto_id?: string | null
          quantidade_telas?: number
          subtotal?: number | null
          unidade_id?: string | null
          valor_tabela?: number | null
          valor_unitario: number
        }
        Update: {
          ativo?: boolean
          contrato_id?: string
          created_at?: string
          created_by?: string | null
          desconto?: number | null
          expansao_id?: string | null
          id?: string
          observacoes?: string | null
          periodicidade?: string | null
          ponto_id?: string | null
          quantidade_telas?: number
          subtotal?: number | null
          unidade_id?: string | null
          valor_tabela?: number | null
          valor_unitario?: number
        }
        Relationships: [
          {
            foreignKeyName: "contrato_estabelecimentos_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contrato_estabelecimentos_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_contrato"
            referencedColumns: ["contrato_id"]
          },
          {
            foreignKeyName: "contrato_estabelecimentos_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contrato_estabelecimentos_expansao_id_fkey"
            columns: ["expansao_id"]
            isOneToOne: false
            referencedRelation: "expansoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contrato_estabelecimentos_ponto_id_fkey"
            columns: ["ponto_id"]
            isOneToOne: false
            referencedRelation: "pontos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contrato_estabelecimentos_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      contrato_templates: {
        Row: {
          ativo: boolean
          codigo_template: string
          conteudo_html: string
          created_at: string
          descricao: string | null
          empresa_operadora_id: string | null
          id: string
          is_default: boolean
          nome: string
          pdf_anexo_key: string | null
          tipo_contrato: string
          updated_at: string
          versao: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          codigo_template: string
          conteudo_html: string
          created_at?: string
          descricao?: string | null
          empresa_operadora_id?: string | null
          id?: string
          is_default?: boolean
          nome: string
          pdf_anexo_key?: string | null
          tipo_contrato: string
          updated_at?: string
          versao?: number
        }
        Update: {
          ativo?: boolean
          codigo_template?: string
          conteudo_html?: string
          created_at?: string
          descricao?: string | null
          empresa_operadora_id?: string | null
          id?: string
          is_default?: boolean
          nome?: string
          pdf_anexo_key?: string | null
          tipo_contrato?: string
          updated_at?: string
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "contrato_templates_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      contrato_versoes: {
        Row: {
          contrato_id: string
          created_at: string
          created_by: string
          id: string
          motivo_alteracao: string
          numero_versao: number
          pdf_url: string | null
          snapshot_dados: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          contrato_id: string
          created_at?: string
          created_by: string
          id?: string
          motivo_alteracao: string
          numero_versao: number
          pdf_url?: string | null
          snapshot_dados: NonNullable<Json>
        }
        Update: {
          contrato_id?: string
          created_at?: string
          created_by?: string
          id?: string
          motivo_alteracao?: string
          numero_versao?: number
          pdf_url?: string | null
          snapshot_dados?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "contrato_versoes_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contrato_versoes_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_contrato"
            referencedColumns: ["contrato_id"]
          },
          {
            foreignKeyName: "contrato_versoes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      contratos: {
        Row: {
          assinado_por: string | null
          assinatura_envelope_id: string | null
          cliente_id: string | null
          created_at: string
          created_by: string | null
          data_fim: string
          data_inicio: string
          data_selecao: string | null
          delete_reason: string | null
          deleted_at: string | null
          deleted_by: string | null
          documento_assinado_em: string | null
          documento_enviado_em: string | null
          empresa_assinado_em: string | null
          empresa_assinado_por: string | null
          empresa_id: string | null
          empresa_operadora_id: string
          empresa_signatario_nome: string | null
          forma_pagamento: string
          gestor_usuario_id: string | null
          id: string
          modelo_comercial: string
          numero_contrato: string
          numero_contrato_legivel: string | null
          pdf_assinado_key: string | null
          pdf_object_key: string | null
          percentual_comissao: number | null
          plano_id: string | null
          ponto_id: string | null
          proposta_id: string | null
          representante_id: string | null
          status_documento: string | null
          status_workflow: string
          template_id: string | null
          template_nome: string | null
          template_versao: number | null
          tipo_contrato: string | null
          updated_at: string
          updated_by: string | null
          usuario_responsavel_id: string | null
          valor_mensal: number
          versao_atual: number
          version: number
        }
        ComputedFields: never
        Insert: {
          assinado_por?: string | null
          assinatura_envelope_id?: string | null
          cliente_id?: string | null
          created_at?: string
          created_by?: string | null
          data_fim: string
          data_inicio: string
          data_selecao?: string | null
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          documento_assinado_em?: string | null
          documento_enviado_em?: string | null
          empresa_assinado_em?: string | null
          empresa_assinado_por?: string | null
          empresa_id?: string | null
          empresa_operadora_id: string
          empresa_signatario_nome?: string | null
          forma_pagamento: string
          gestor_usuario_id?: string | null
          id?: string
          modelo_comercial?: string
          numero_contrato: string
          numero_contrato_legivel?: string | null
          pdf_assinado_key?: string | null
          pdf_object_key?: string | null
          percentual_comissao?: number | null
          plano_id?: string | null
          ponto_id?: string | null
          proposta_id?: string | null
          representante_id?: string | null
          status_documento?: string | null
          status_workflow?: string
          template_id?: string | null
          template_nome?: string | null
          template_versao?: number | null
          tipo_contrato?: string | null
          updated_at?: string
          updated_by?: string | null
          usuario_responsavel_id?: string | null
          valor_mensal: number
          versao_atual?: number
          version?: number
        }
        Update: {
          assinado_por?: string | null
          assinatura_envelope_id?: string | null
          cliente_id?: string | null
          created_at?: string
          created_by?: string | null
          data_fim?: string
          data_inicio?: string
          data_selecao?: string | null
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          documento_assinado_em?: string | null
          documento_enviado_em?: string | null
          empresa_assinado_em?: string | null
          empresa_assinado_por?: string | null
          empresa_id?: string | null
          empresa_operadora_id?: string
          empresa_signatario_nome?: string | null
          forma_pagamento?: string
          gestor_usuario_id?: string | null
          id?: string
          modelo_comercial?: string
          numero_contrato?: string
          numero_contrato_legivel?: string | null
          pdf_assinado_key?: string | null
          pdf_object_key?: string | null
          percentual_comissao?: number | null
          plano_id?: string | null
          ponto_id?: string | null
          proposta_id?: string | null
          representante_id?: string | null
          status_documento?: string | null
          status_workflow?: string
          template_id?: string | null
          template_nome?: string | null
          template_versao?: number | null
          tipo_contrato?: string | null
          updated_at?: string
          updated_by?: string | null
          usuario_responsavel_id?: string | null
          valor_mensal?: number
          versao_atual?: number
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "contratos_assinado_por_fkey"
            columns: ["assinado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "contratos_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_gestor_usuario_id_fkey"
            columns: ["gestor_usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "planos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_ponto_id_fkey"
            columns: ["ponto_id"]
            isOneToOne: false
            referencedRelation: "pontos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_proposta_id_fkey"
            columns: ["proposta_id"]
            isOneToOne: false
            referencedRelation: "propostas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_representante_id_fkey"
            columns: ["representante_id"]
            isOneToOne: false
            referencedRelation: "representantes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "contrato_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_usuario_responsavel_id_fkey"
            columns: ["usuario_responsavel_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      conversa_mensagens: {
        Row: {
          conversa_id: string
          created_at: string
          empresa_operadora_id: string
          id: string
          mensagem: string
          remetente_id: string
        }
        ComputedFields: never
        Insert: {
          conversa_id: string
          created_at?: string
          empresa_operadora_id: string
          id?: string
          mensagem: string
          remetente_id: string
        }
        Update: {
          conversa_id?: string
          created_at?: string
          empresa_operadora_id?: string
          id?: string
          mensagem?: string
          remetente_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversa_mensagens_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "conversas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversa_mensagens_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversa_mensagens_remetente_id_fkey"
            columns: ["remetente_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      conversa_participantes: {
        Row: {
          conversa_id: string
          created_at: string
          ultima_leitura: string | null
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          conversa_id: string
          created_at?: string
          ultima_leitura?: string | null
          usuario_id: string
        }
        Update: {
          conversa_id?: string
          created_at?: string
          ultima_leitura?: string | null
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversa_participantes_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "conversas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversa_participantes_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      conversas: {
        Row: {
          created_at: string
          criado_por: string | null
          empresa_operadora_id: string
          id: string
          nome: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          criado_por?: string | null
          empresa_operadora_id: string
          id?: string
          nome?: string | null
          tipo?: string
        }
        Update: {
          created_at?: string
          criado_por?: string | null
          empresa_operadora_id?: string
          id?: string
          nome?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversas_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversas_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      corporate_modules: {
        Row: {
          created_at: string | null
          id: string
          is_active: boolean | null
          module_key: string
          name: string
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          module_key: string
          name: string
          organization_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          module_key?: string
          name?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "corporate_modules_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      corporate_navigation: {
        Row: {
          created_at: string | null
          display_order: number | null
          enabled: boolean | null
          feature_flag: string | null
          icon: string | null
          id: string
          module_key: string
          name: string
          organization_id: string | null
          parent_id: string | null
          permission_required: string | null
          required_license: string | null
          route: string | null
          updated_at: string | null
          visible: boolean | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          display_order?: number | null
          enabled?: boolean | null
          feature_flag?: string | null
          icon?: string | null
          id?: string
          module_key: string
          name: string
          organization_id?: string | null
          parent_id?: string | null
          permission_required?: string | null
          required_license?: string | null
          route?: string | null
          updated_at?: string | null
          visible?: boolean | null
        }
        Update: {
          created_at?: string | null
          display_order?: number | null
          enabled?: boolean | null
          feature_flag?: string | null
          icon?: string | null
          id?: string
          module_key?: string
          name?: string
          organization_id?: string | null
          parent_id?: string | null
          permission_required?: string | null
          required_license?: string | null
          route?: string | null
          updated_at?: string | null
          visible?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "corporate_navigation_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "corporate_navigation_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "corporate_navigation"
            referencedColumns: ["id"]
          },
        ]
      }
      corporate_settings: {
        Row: {
          created_at: string | null
          id: string
          organization_id: string
          setting_key: string
          setting_value: NonNullable<Json>
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          organization_id: string
          setting_key: string
          setting_value?: NonNullable<Json>
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          organization_id?: string
          setting_key?: string
          setting_value?: NonNullable<Json>
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "corporate_settings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      departments: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          name: string
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          name: string
          organization_id: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          name?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "departments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      designers: {
        Row: {
          ativo: boolean
          created_at: string
          empresa_operadora_id: string
          especialidade: string | null
          id: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          empresa_operadora_id: string
          especialidade?: string | null
          id?: string
          usuario_id: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          empresa_operadora_id?: string
          especialidade?: string | null
          id?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "designers_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "designers_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: true
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      device_health: {
        Row: {
          app_version: string | null
          battery_health: string | null
          battery_level: number | null
          battery_status: string | null
          battery_temperature_celsius: number | null
          connection_status: string | null
          cpu_cores: number | null
          cpu_frequency_mhz: number | null
          cpu_model: string | null
          cpu_usage_percent: number | null
          current_media_id: string | null
          current_playlist_id: string | null
          device_id: string
          ip_address: string | null
          last_playback_at: string | null
          last_playback_error: string | null
          last_seen: string | null
          last_sync_at: string | null
          media_count: number | null
          memory_free_mb: number | null
          memory_total_mb: number | null
          memory_usage_percent: number | null
          memory_used_mb: number | null
          network_type: string | null
          pending_media_count: number | null
          playback_error_count: number | null
          player_version: string | null
          recorded_at: string | null
          screen_height: number | null
          screen_orientation: string | null
          screen_refresh_rate: number | null
          screen_width: number | null
          status: string | null
          storage_free_mb: number | null
          storage_total_mb: number | null
          storage_usage_percent: number | null
          storage_used_mb: number | null
          sync_status: string | null
          telemetry_protocol_version: number | null
          temperature_celsius: number | null
          temperature_source: string | null
          thermal_status: string | null
          uptime_seconds: number | null
          wifi_signal_dbm: number | null
        }
        ComputedFields: never
        Insert: {
          app_version?: string | null
          battery_health?: string | null
          battery_level?: number | null
          battery_status?: string | null
          battery_temperature_celsius?: number | null
          connection_status?: string | null
          cpu_cores?: number | null
          cpu_frequency_mhz?: number | null
          cpu_model?: string | null
          cpu_usage_percent?: number | null
          current_media_id?: string | null
          current_playlist_id?: string | null
          device_id: string
          ip_address?: string | null
          last_playback_at?: string | null
          last_playback_error?: string | null
          last_seen?: string | null
          last_sync_at?: string | null
          media_count?: number | null
          memory_free_mb?: number | null
          memory_total_mb?: number | null
          memory_usage_percent?: number | null
          memory_used_mb?: number | null
          network_type?: string | null
          pending_media_count?: number | null
          playback_error_count?: number | null
          player_version?: string | null
          recorded_at?: string | null
          screen_height?: number | null
          screen_orientation?: string | null
          screen_refresh_rate?: number | null
          screen_width?: number | null
          status?: string | null
          storage_free_mb?: number | null
          storage_total_mb?: number | null
          storage_usage_percent?: number | null
          storage_used_mb?: number | null
          sync_status?: string | null
          telemetry_protocol_version?: number | null
          temperature_celsius?: number | null
          temperature_source?: string | null
          thermal_status?: string | null
          uptime_seconds?: number | null
          wifi_signal_dbm?: number | null
        }
        Update: {
          app_version?: string | null
          battery_health?: string | null
          battery_level?: number | null
          battery_status?: string | null
          battery_temperature_celsius?: number | null
          connection_status?: string | null
          cpu_cores?: number | null
          cpu_frequency_mhz?: number | null
          cpu_model?: string | null
          cpu_usage_percent?: number | null
          current_media_id?: string | null
          current_playlist_id?: string | null
          device_id?: string
          ip_address?: string | null
          last_playback_at?: string | null
          last_playback_error?: string | null
          last_seen?: string | null
          last_sync_at?: string | null
          media_count?: number | null
          memory_free_mb?: number | null
          memory_total_mb?: number | null
          memory_usage_percent?: number | null
          memory_used_mb?: number | null
          network_type?: string | null
          pending_media_count?: number | null
          playback_error_count?: number | null
          player_version?: string | null
          recorded_at?: string | null
          screen_height?: number | null
          screen_orientation?: string | null
          screen_refresh_rate?: number | null
          screen_width?: number | null
          status?: string | null
          storage_free_mb?: number | null
          storage_total_mb?: number | null
          storage_usage_percent?: number | null
          storage_used_mb?: number | null
          sync_status?: string | null
          telemetry_protocol_version?: number | null
          temperature_celsius?: number | null
          temperature_source?: string | null
          thermal_status?: string | null
          uptime_seconds?: number | null
          wifi_signal_dbm?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "device_health_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: true
            referencedRelation: "devices"
            referencedColumns: ["id"]
          },
        ]
      }
      device_logs: {
        Row: {
          created_at: string | null
          device_id: string | null
          id: string
          log_type: string | null
          message: string | null
          occurrence_time: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          device_id?: string | null
          id?: string
          log_type?: string | null
          message?: string | null
          occurrence_time?: string | null
        }
        Update: {
          created_at?: string | null
          device_id?: string | null
          id?: string
          log_type?: string | null
          message?: string | null
          occurrence_time?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "device_logs_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "devices"
            referencedColumns: ["id"]
          },
        ]
      }
      device_pairing_codes: {
        Row: {
          created_at: string
          device_model: string | null
          expires_at: string
          id: string
          identity_hash: string
          pairing_code: string
          screen_id: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_model?: string | null
          expires_at: string
          id?: string
          identity_hash: string
          pairing_code: string
          screen_id?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          device_model?: string | null
          expires_at?: string
          id?: string
          identity_hash?: string
          pairing_code?: string
          screen_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "device_pairing_codes_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_tela"
            referencedColumns: ["tela_id"]
          },
          {
            foreignKeyName: "device_pairing_codes_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "screens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "device_pairing_codes_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "vw_offline_screens"
            referencedColumns: ["id"]
          },
        ]
      }
      device_telemetry: {
        Row: {
          battery_level: number | null
          battery_status: string | null
          cpu_temperature_celsius: number | null
          cpu_usage_percent: number | null
          device_id: string
          id: number
          memory_free_mb: number | null
          memory_total_mb: number | null
          memory_usage_percent: number | null
          memory_used_mb: number | null
          network_type: string | null
          playback_status: string | null
          recorded_at: string
          storage_free_mb: number | null
          storage_total_mb: number | null
          storage_used_mb: number | null
          sync_status: string | null
          temperature_celsius: number | null
          thermal_status: string | null
          uptime_seconds: number | null
          wifi_signal_dbm: number | null
        }
        ComputedFields: never
        Insert: {
          battery_level?: number | null
          battery_status?: string | null
          cpu_temperature_celsius?: number | null
          cpu_usage_percent?: number | null
          device_id: string
          id?: number
          memory_free_mb?: number | null
          memory_total_mb?: number | null
          memory_usage_percent?: number | null
          memory_used_mb?: number | null
          network_type?: string | null
          playback_status?: string | null
          recorded_at?: string
          storage_free_mb?: number | null
          storage_total_mb?: number | null
          storage_used_mb?: number | null
          sync_status?: string | null
          temperature_celsius?: number | null
          thermal_status?: string | null
          uptime_seconds?: number | null
          wifi_signal_dbm?: number | null
        }
        Update: {
          battery_level?: number | null
          battery_status?: string | null
          cpu_temperature_celsius?: number | null
          cpu_usage_percent?: number | null
          device_id?: string
          id?: number
          memory_free_mb?: number | null
          memory_total_mb?: number | null
          memory_usage_percent?: number | null
          memory_used_mb?: number | null
          network_type?: string | null
          playback_status?: string | null
          recorded_at?: string
          storage_free_mb?: number | null
          storage_total_mb?: number | null
          storage_used_mb?: number | null
          sync_status?: string | null
          temperature_celsius?: number | null
          thermal_status?: string | null
          uptime_seconds?: number | null
          wifi_signal_dbm?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "device_telemetry_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "devices"
            referencedColumns: ["id"]
          },
        ]
      }
      devices: {
        Row: {
          activated_at: string | null
          alerta_dispensado_em: string | null
          android_id: string | null
          app_version: string | null
          architecture: string | null
          brand: string | null
          cpu_cores: number | null
          cpu_model: string | null
          created_at: string | null
          current_playlist_id: string | null
          device_name: string | null
          device_type: string | null
          first_seen_at: string | null
          gpu: string | null
          id: string
          identity_hash: string | null
          ip_address: string | null
          is_online: boolean | null
          last_heartbeat: string | null
          last_seen: string | null
          mac_address: string | null
          manufacturer: string | null
          model: string | null
          name: string
          os_name: string | null
          os_sdk: number | null
          os_version: string | null
          player_version: string | null
          ram_total_mb: number | null
          revoked_at: string | null
          screen_density: number | null
          screen_height: number | null
          screen_id: string | null
          screen_refresh_rate: number | null
          screen_token: string | null
          screen_width: number | null
          serial_number: string | null
          storage_available: number | null
          storage_total_mb: number | null
          telemetry_protocol_version: number | null
          uptime_seconds: number | null
        }
        ComputedFields: never
        Insert: {
          activated_at?: string | null
          alerta_dispensado_em?: string | null
          android_id?: string | null
          app_version?: string | null
          architecture?: string | null
          brand?: string | null
          cpu_cores?: number | null
          cpu_model?: string | null
          created_at?: string | null
          current_playlist_id?: string | null
          device_name?: string | null
          device_type?: string | null
          first_seen_at?: string | null
          gpu?: string | null
          id?: string
          identity_hash?: string | null
          ip_address?: string | null
          is_online?: boolean | null
          last_heartbeat?: string | null
          last_seen?: string | null
          mac_address?: string | null
          manufacturer?: string | null
          model?: string | null
          name: string
          os_name?: string | null
          os_sdk?: number | null
          os_version?: string | null
          player_version?: string | null
          ram_total_mb?: number | null
          revoked_at?: string | null
          screen_density?: number | null
          screen_height?: number | null
          screen_id?: string | null
          screen_refresh_rate?: number | null
          screen_token?: string | null
          screen_width?: number | null
          serial_number?: string | null
          storage_available?: number | null
          storage_total_mb?: number | null
          telemetry_protocol_version?: number | null
          uptime_seconds?: number | null
        }
        Update: {
          activated_at?: string | null
          alerta_dispensado_em?: string | null
          android_id?: string | null
          app_version?: string | null
          architecture?: string | null
          brand?: string | null
          cpu_cores?: number | null
          cpu_model?: string | null
          created_at?: string | null
          current_playlist_id?: string | null
          device_name?: string | null
          device_type?: string | null
          first_seen_at?: string | null
          gpu?: string | null
          id?: string
          identity_hash?: string | null
          ip_address?: string | null
          is_online?: boolean | null
          last_heartbeat?: string | null
          last_seen?: string | null
          mac_address?: string | null
          manufacturer?: string | null
          model?: string | null
          name?: string
          os_name?: string | null
          os_sdk?: number | null
          os_version?: string | null
          player_version?: string | null
          ram_total_mb?: number | null
          revoked_at?: string | null
          screen_density?: number | null
          screen_height?: number | null
          screen_id?: string | null
          screen_refresh_rate?: number | null
          screen_token?: string | null
          screen_width?: number | null
          serial_number?: string | null
          storage_available?: number | null
          storage_total_mb?: number | null
          telemetry_protocol_version?: number | null
          uptime_seconds?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "devices_current_playlist_id_fkey"
            columns: ["current_playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["id"]
          },
        ]
      }
      download_status: {
        Row: {
          device_id: string
          media_id: string
          progress: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          device_id: string
          media_id: string
          progress?: number | null
          updated_at?: string | null
        }
        Update: {
          device_id?: string
          media_id?: string
          progress?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      dw_dim_representante: {
        Row: {
          codigo_representante: number
          empresa_operadora_id: string
          razao_social: string | null
          representante_id: string
        }
        ComputedFields: never
        Insert: {
          codigo_representante: number
          empresa_operadora_id: string
          razao_social?: string | null
          representante_id: string
        }
        Update: {
          codigo_representante?: number
          empresa_operadora_id?: string
          razao_social?: string | null
          representante_id?: string
        }
        Relationships: []
      }
      dw_dim_tempo: {
        Row: {
          ano: number
          dia: number
          dia_semana: number
          e_fim_semana: boolean
          mes: number
          tempo_id: string
          trimestre: number
        }
        ComputedFields: never
        Insert: {
          ano: number
          dia: number
          dia_semana: number
          e_fim_semana: boolean
          mes: number
          tempo_id: string
          trimestre: number
        }
        Update: {
          ano?: number
          dia?: number
          dia_semana?: number
          e_fim_semana?: boolean
          mes?: number
          tempo_id?: string
          trimestre?: number
        }
        Relationships: []
      }
      dw_operacao: {
        Row: {
          created_at: string
          data_referencia: string
          empresa_operadora_id: string
          id: string
          incidentes_abertos: number | null
          taxa_uptime: number | null
          total_players_offline: number | null
          total_telas_ativas: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_referencia: string
          empresa_operadora_id: string
          id?: string
          incidentes_abertos?: number | null
          taxa_uptime?: number | null
          total_players_offline?: number | null
          total_telas_ativas?: number | null
        }
        Update: {
          created_at?: string
          data_referencia?: string
          empresa_operadora_id?: string
          id?: string
          incidentes_abertos?: number | null
          taxa_uptime?: number | null
          total_players_offline?: number | null
          total_telas_ativas?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "dw_operacao_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      dw_receita: {
        Row: {
          comissoes_pagas: number | null
          created_at: string
          empresa_operadora_id: string
          id: string
          inadimplencia: number | null
          mes_referencia: string
          receita_prevista: number | null
          receita_realizada: number | null
        }
        ComputedFields: never
        Insert: {
          comissoes_pagas?: number | null
          created_at?: string
          empresa_operadora_id: string
          id?: string
          inadimplencia?: number | null
          mes_referencia: string
          receita_prevista?: number | null
          receita_realizada?: number | null
        }
        Update: {
          comissoes_pagas?: number | null
          created_at?: string
          empresa_operadora_id?: string
          id?: string
          inadimplencia?: number | null
          mes_referencia?: string
          receita_prevista?: number | null
          receita_realizada?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "dw_receita_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      empresa_operadora: {
        Row: {
          cnpj: string
          configuracoes: Json | null
          created_at: string
          created_by: string | null
          delete_reason: string | null
          deleted_at: string | null
          deleted_by: string | null
          dominio_customizado: string | null
          email: string
          id: string
          logo_url: string | null
          nome: string
          nome_fantasia: string
          status: string
          telefone: string | null
          updated_at: string
          updated_by: string | null
          version: number
        }
        ComputedFields: never
        Insert: {
          cnpj: string
          configuracoes?: Json | null
          created_at?: string
          created_by?: string | null
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          dominio_customizado?: string | null
          email: string
          id?: string
          logo_url?: string | null
          nome: string
          nome_fantasia: string
          status?: string
          telefone?: string | null
          updated_at?: string
          updated_by?: string | null
          version?: number
        }
        Update: {
          cnpj?: string
          configuracoes?: Json | null
          created_at?: string
          created_by?: string | null
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          dominio_customizado?: string | null
          email?: string
          id?: string
          logo_url?: string | null
          nome?: string
          nome_fantasia?: string
          status?: string
          telefone?: string | null
          updated_at?: string
          updated_by?: string | null
          version?: number
        }
        Relationships: []
      }
      empresas: {
        Row: {
          bairro: string | null
          cargo_representante: string | null
          cep: string | null
          cidade: string | null
          cliente_id: string
          cnpj: string | null
          complemento: string | null
          created_at: string
          created_by: string | null
          delete_reason: string | null
          deleted_at: string | null
          deleted_by: string | null
          email: string
          estado: string | null
          id: string
          logradouro: string | null
          nome_fantasia: string
          numero: string | null
          observacoes: string | null
          razao_social: string
          representante_legal: string | null
          segmento: string | null
          telefone: string | null
          updated_at: string
          updated_by: string | null
          version: number
          whatsapp: string
        }
        ComputedFields: never
        Insert: {
          bairro?: string | null
          cargo_representante?: string | null
          cep?: string | null
          cidade?: string | null
          cliente_id: string
          cnpj?: string | null
          complemento?: string | null
          created_at?: string
          created_by?: string | null
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          email: string
          estado?: string | null
          id?: string
          logradouro?: string | null
          nome_fantasia: string
          numero?: string | null
          observacoes?: string | null
          razao_social: string
          representante_legal?: string | null
          segmento?: string | null
          telefone?: string | null
          updated_at?: string
          updated_by?: string | null
          version?: number
          whatsapp: string
        }
        Update: {
          bairro?: string | null
          cargo_representante?: string | null
          cep?: string | null
          cidade?: string | null
          cliente_id?: string
          cnpj?: string | null
          complemento?: string | null
          created_at?: string
          created_by?: string | null
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          email?: string
          estado?: string | null
          id?: string
          logradouro?: string | null
          nome_fantasia?: string
          numero?: string | null
          observacoes?: string | null
          razao_social?: string
          representante_legal?: string | null
          segmento?: string | null
          telefone?: string | null
          updated_at?: string
          updated_by?: string | null
          version?: number
          whatsapp?: string
        }
        Relationships: [
          {
            foreignKeyName: "empresas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "empresas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "empresas_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "empresas_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      encarte_itens: {
        Row: {
          created_at: string
          destaque: boolean
          encarte_id: string
          id: string
          oferta_id: string
          ordem: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          destaque?: boolean
          encarte_id: string
          id?: string
          oferta_id: string
          ordem?: number
        }
        Update: {
          created_at?: string
          destaque?: boolean
          encarte_id?: string
          id?: string
          oferta_id?: string
          ordem?: number
        }
        Relationships: [
          {
            foreignKeyName: "encarte_itens_encarte_id_fkey"
            columns: ["encarte_id"]
            isOneToOne: false
            referencedRelation: "encartes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encarte_itens_encarte_id_fkey"
            columns: ["encarte_id"]
            isOneToOne: false
            referencedRelation: "vw_encartes_publicos"
            referencedColumns: ["encarte_id"]
          },
          {
            foreignKeyName: "encarte_itens_oferta_id_fkey"
            columns: ["oferta_id"]
            isOneToOne: false
            referencedRelation: "ofertas"
            referencedColumns: ["id"]
          },
        ]
      }
      encartes: {
        Row: {
          capa_url: string | null
          cliente_id: string
          cor_primaria: string | null
          cor_secundaria: string | null
          created_at: string
          data_fim: string | null
          data_inicio: string | null
          descricao: string | null
          empresa_operadora_id: string
          id: string
          logo_url: string | null
          status: string
          titulo: string
          updated_at: string
          usuario_id: string | null
          visitas: number | null
        }
        ComputedFields: never
        Insert: {
          capa_url?: string | null
          cliente_id: string
          cor_primaria?: string | null
          cor_secundaria?: string | null
          created_at?: string
          data_fim?: string | null
          data_inicio?: string | null
          descricao?: string | null
          empresa_operadora_id: string
          id?: string
          logo_url?: string | null
          status?: string
          titulo: string
          updated_at?: string
          usuario_id?: string | null
          visitas?: number | null
        }
        Update: {
          capa_url?: string | null
          cliente_id?: string
          cor_primaria?: string | null
          cor_secundaria?: string | null
          created_at?: string
          data_fim?: string | null
          data_inicio?: string | null
          descricao?: string | null
          empresa_operadora_id?: string
          id?: string
          logo_url?: string | null
          status?: string
          titulo?: string
          updated_at?: string
          usuario_id?: string | null
          visitas?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "encartes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encartes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "encartes_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encartes_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      equipamentos: {
        Row: {
          created_at: string
          fabricante: string
          id: string
          mac_address: string
          modelo: string
          serial_number: string
          sistema_operacional: string
          status: string
          tela_id: string | null
          updated_at: string
          versao_firmware: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          fabricante: string
          id?: string
          mac_address: string
          modelo: string
          serial_number: string
          sistema_operacional: string
          status?: string
          tela_id?: string | null
          updated_at?: string
          versao_firmware?: string | null
        }
        Update: {
          created_at?: string
          fabricante?: string
          id?: string
          mac_address?: string
          modelo?: string
          serial_number?: string
          sistema_operacional?: string
          status?: string
          tela_id?: string | null
          updated_at?: string
          versao_firmware?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "equipamentos_tela_id_fkey"
            columns: ["tela_id"]
            isOneToOne: true
            referencedRelation: "telas"
            referencedColumns: ["id"]
          },
        ]
      }
      eventos: {
        Row: {
          created_at: string
          created_by: string | null
          empresa_operadora_id: string
          entidade_id: string
          entidade_origem: string
          id: string
          payload: NonNullable<Json>
          processado: boolean
          tipo_evento: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          empresa_operadora_id: string
          entidade_id: string
          entidade_origem: string
          id?: string
          payload?: NonNullable<Json>
          processado?: boolean
          tipo_evento: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          empresa_operadora_id?: string
          entidade_id?: string
          entidade_origem?: string
          id?: string
          payload?: NonNullable<Json>
          processado?: boolean
          tipo_evento?: string
        }
        Relationships: [
          {
            foreignKeyName: "eventos_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eventos_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      eventos_tentativas: {
        Row: {
          erro_mensagem: string | null
          evento_id: string
          executado_em: string
          id: string
          tentativa_numero: number
        }
        ComputedFields: never
        Insert: {
          erro_mensagem?: string | null
          evento_id: string
          executado_em?: string
          id?: string
          tentativa_numero: number
        }
        Update: {
          erro_mensagem?: string | null
          evento_id?: string
          executado_em?: string
          id?: string
          tentativa_numero?: number
        }
        Relationships: [
          {
            foreignKeyName: "eventos_tentativas_evento_id_fkey"
            columns: ["evento_id"]
            isOneToOne: false
            referencedRelation: "eventos"
            referencedColumns: ["id"]
          },
        ]
      }
      exibicoes_diarias: {
        Row: {
          dia: string
          exibicoes: number
          media_id: string
          primeira: string | null
          screen_id: string
          segundos: number
          ultima: string | null
          zona_numero: number
        }
        ComputedFields: never
        Insert: {
          dia: string
          exibicoes?: number
          media_id?: string
          primeira?: string | null
          screen_id: string
          segundos?: number
          ultima?: string | null
          zona_numero?: number
        }
        Update: {
          dia?: string
          exibicoes?: number
          media_id?: string
          primeira?: string | null
          screen_id?: string
          segundos?: number
          ultima?: string | null
          zona_numero?: number
        }
        Relationships: []
      }
      expansao_itens: {
        Row: {
          created_at: string
          expansao_id: string
          id: string
          quantidade_telas: number
          unidade_id: string
          valor_total: number
          valor_unitario: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expansao_id: string
          id?: string
          quantidade_telas?: number
          unidade_id: string
          valor_total: number
          valor_unitario: number
        }
        Update: {
          created_at?: string
          expansao_id?: string
          id?: string
          quantidade_telas?: number
          unidade_id?: string
          valor_total?: number
          valor_unitario?: number
        }
        Relationships: [
          {
            foreignKeyName: "expansao_itens_expansao_id_fkey"
            columns: ["expansao_id"]
            isOneToOne: false
            referencedRelation: "expansoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expansao_itens_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      expansoes: {
        Row: {
          aprovado_em: string | null
          aprovado_por: string | null
          contrato_id: string
          created_at: string
          empresa_operadora_id: string
          id: string
          justificativa: string | null
          motivo_rejeicao: string | null
          solicitado_por: string | null
          status: string
          updated_at: string
          valor_contrato_atual: number
          valor_novo_contrato: number
        }
        ComputedFields: never
        Insert: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          contrato_id: string
          created_at?: string
          empresa_operadora_id: string
          id?: string
          justificativa?: string | null
          motivo_rejeicao?: string | null
          solicitado_por?: string | null
          status?: string
          updated_at?: string
          valor_contrato_atual: number
          valor_novo_contrato: number
        }
        Update: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          contrato_id?: string
          created_at?: string
          empresa_operadora_id?: string
          id?: string
          justificativa?: string | null
          motivo_rejeicao?: string | null
          solicitado_por?: string | null
          status?: string
          updated_at?: string
          valor_contrato_atual?: number
          valor_novo_contrato?: number
        }
        Relationships: [
          {
            foreignKeyName: "expansoes_aprovado_por_fkey"
            columns: ["aprovado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expansoes_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expansoes_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_contrato"
            referencedColumns: ["contrato_id"]
          },
          {
            foreignKeyName: "expansoes_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expansoes_solicitado_por_fkey"
            columns: ["solicitado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      external_links: {
        Row: {
          created_at: string
          embed_code: string | null
          id: string
          is_active: boolean
          platform: string
          thumbnail_url: string | null
          title: string
          updated_at: string
          url: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          embed_code?: string | null
          id?: string
          is_active?: boolean
          platform: string
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          url: string
          user_id: string
        }
        Update: {
          created_at?: string
          embed_code?: string | null
          id?: string
          is_active?: boolean
          platform?: string
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          url?: string
          user_id?: string
        }
        Relationships: []
      }
      feature_flags: {
        Row: {
          ativo_global: boolean
          chave: string
          created_at: string
          descricao: string
          id: string
        }
        ComputedFields: never
        Insert: {
          ativo_global?: boolean
          chave: string
          created_at?: string
          descricao: string
          id?: string
        }
        Update: {
          ativo_global?: boolean
          chave?: string
          created_at?: string
          descricao?: string
          id?: string
        }
        Relationships: []
      }
      feature_flags_empresa: {
        Row: {
          ativo: boolean
          configuracao_opcional: Json | null
          created_at: string
          empresa_operadora_id: string
          feature_flag_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          configuracao_opcional?: Json | null
          created_at?: string
          empresa_operadora_id: string
          feature_flag_id: string
          id?: string
        }
        Update: {
          ativo?: boolean
          configuracao_opcional?: Json | null
          created_at?: string
          empresa_operadora_id?: string
          feature_flag_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "feature_flags_empresa_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feature_flags_empresa_feature_flag_id_fkey"
            columns: ["feature_flag_id"]
            isOneToOne: false
            referencedRelation: "feature_flags"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_auditoria: {
        Row: {
          created_at: string
          detalhes: Json | null
          empresa_operadora_id: string | null
          evento: string
          id: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detalhes?: Json | null
          empresa_operadora_id?: string | null
          evento: string
          id?: string
          usuario_id?: string | null
        }
        Update: {
          created_at?: string
          detalhes?: Json | null
          empresa_operadora_id?: string | null
          evento?: string
          id?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_auditoria_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_auditoria_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_lancamentos: {
        Row: {
          cliente_id: string
          contrato_id: string
          created_at: string
          created_by: string | null
          empresa_operadora_id: string
          id: string
          numero_parcelas: number
          status_geral: string
          updated_at: string
          updated_by: string | null
          valor_total_contrato: number
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          contrato_id: string
          created_at?: string
          created_by?: string | null
          empresa_operadora_id: string
          id?: string
          numero_parcelas?: number
          status_geral?: string
          updated_at?: string
          updated_by?: string | null
          valor_total_contrato: number
        }
        Update: {
          cliente_id?: string
          contrato_id?: string
          created_at?: string
          created_by?: string | null
          empresa_operadora_id?: string
          id?: string
          numero_parcelas?: number
          status_geral?: string
          updated_at?: string
          updated_by?: string | null
          valor_total_contrato?: number
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_lancamentos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_lancamentos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "financeiro_lancamentos_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_lancamentos_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_contrato"
            referencedColumns: ["contrato_id"]
          },
          {
            foreignKeyName: "financeiro_lancamentos_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_lancamentos_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_lancamentos_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      fluxo_caixa: {
        Row: {
          categoria: string
          cliente_id: string | null
          contrato_id: string | null
          created_at: string
          data_movimento: string
          data_prevista: string | null
          data_realizada: string | null
          descricao: string
          empresa_operadora_id: string | null
          id: string
          origem_id: string | null
          origem_tipo: string | null
          status: string
          tipo: string
          updated_at: string
          valor: number
          valor_previsto: number | null
          valor_realizado: number
        }
        ComputedFields: never
        Insert: {
          categoria: string
          cliente_id?: string | null
          contrato_id?: string | null
          created_at?: string
          data_movimento?: string
          data_prevista?: string | null
          data_realizada?: string | null
          descricao: string
          empresa_operadora_id?: string | null
          id?: string
          origem_id?: string | null
          origem_tipo?: string | null
          status?: string
          tipo: string
          updated_at?: string
          valor: number
          valor_previsto?: number | null
          valor_realizado?: number
        }
        Update: {
          categoria?: string
          cliente_id?: string | null
          contrato_id?: string | null
          created_at?: string
          data_movimento?: string
          data_prevista?: string | null
          data_realizada?: string | null
          descricao?: string
          empresa_operadora_id?: string | null
          id?: string
          origem_id?: string | null
          origem_tipo?: string | null
          status?: string
          tipo?: string
          updated_at?: string
          valor?: number
          valor_previsto?: number | null
          valor_realizado?: number
        }
        Relationships: [
          {
            foreignKeyName: "fluxo_caixa_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      galeria_midias: {
        Row: {
          chave: string
          criado_em: string
          midia_id: string
          origem: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          chave: string
          criado_em?: string
          midia_id: string
          origem: string
          usuario_id?: string
        }
        Update: {
          chave?: string
          criado_em?: string
          midia_id?: string
          origem?: string
          usuario_id?: string
        }
        Relationships: []
      }
      galeria_pastas: {
        Row: {
          atualizado_em: string
          capa_url: string | null
          chave: string
          criado_em: string
          id: string
          nome: string
          segmento: string | null
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          capa_url?: string | null
          chave: string
          criado_em?: string
          id?: string
          nome: string
          segmento?: string | null
          usuario_id?: string
        }
        Update: {
          atualizado_em?: string
          capa_url?: string | null
          chave?: string
          criado_em?: string
          id?: string
          nome?: string
          segmento?: string | null
          usuario_id?: string
        }
        Relationships: []
      }
      gestor_marcas: {
        Row: {
          cor_primaria: string
          cor_secundaria: string
          created_at: string
          empresa_operadora_id: string
          logo_url: string | null
          nome_marca: string
          slogan: string | null
          updated_at: string
          usar_no_player: boolean
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          cor_primaria?: string
          cor_secundaria?: string
          created_at?: string
          empresa_operadora_id: string
          logo_url?: string | null
          nome_marca: string
          slogan?: string | null
          updated_at?: string
          usar_no_player?: boolean
          usuario_id: string
        }
        Update: {
          cor_primaria?: string
          cor_secundaria?: string
          created_at?: string
          empresa_operadora_id?: string
          logo_url?: string | null
          nome_marca?: string
          slogan?: string | null
          updated_at?: string
          usar_no_player?: boolean
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gestor_marcas_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gestor_marcas_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: true
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      grade_exibicao: {
        Row: {
          agendamento_id: string
          created_at: string
          dias_semana: number[] | null
          hora_fim: string
          hora_inicio: string
          id: string
          intervalo_segundos: number
          player_id: string | null
          playlist_id: string | null
          quantidade_insercoes: number
          tela_id: string | null
          tempo_exibicao_segundos: number
          unidade_id: string | null
        }
        ComputedFields: never
        Insert: {
          agendamento_id: string
          created_at?: string
          dias_semana?: number[] | null
          hora_fim?: string
          hora_inicio?: string
          id?: string
          intervalo_segundos?: number
          player_id?: string | null
          playlist_id?: string | null
          quantidade_insercoes?: number
          tela_id?: string | null
          tempo_exibicao_segundos?: number
          unidade_id?: string | null
        }
        Update: {
          agendamento_id?: string
          created_at?: string
          dias_semana?: number[] | null
          hora_fim?: string
          hora_inicio?: string
          id?: string
          intervalo_segundos?: number
          player_id?: string | null
          playlist_id?: string | null
          quantidade_insercoes?: number
          tela_id?: string | null
          tempo_exibicao_segundos?: number
          unidade_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "grade_exibicao_agendamento_id_fkey"
            columns: ["agendamento_id"]
            isOneToOne: false
            referencedRelation: "agendamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grade_exibicao_agendamento_id_fkey"
            columns: ["agendamento_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_campanha"
            referencedColumns: ["agendamento_id"]
          },
          {
            foreignKeyName: "grade_exibicao_agendamento_id_fkey"
            columns: ["agendamento_id"]
            isOneToOne: false
            referencedRelation: "dw_fact_exibicao"
            referencedColumns: ["agendamento_id"]
          },
          {
            foreignKeyName: "grade_exibicao_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_player"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "grade_exibicao_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grade_exibicao_playlist_id_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grade_exibicao_tela_id_fkey"
            columns: ["tela_id"]
            isOneToOne: false
            referencedRelation: "telas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grade_exibicao_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      historico_financeiro: {
        Row: {
          contrato_id: string
          created_at: string
          id: string
          motivo_alteracao: string
          usuario_responsavel_id: string
          valor_anterior: number
          valor_novo: number
        }
        ComputedFields: never
        Insert: {
          contrato_id: string
          created_at?: string
          id?: string
          motivo_alteracao: string
          usuario_responsavel_id: string
          valor_anterior: number
          valor_novo: number
        }
        Update: {
          contrato_id?: string
          created_at?: string
          id?: string
          motivo_alteracao?: string
          usuario_responsavel_id?: string
          valor_anterior?: number
          valor_novo?: number
        }
        Relationships: [
          {
            foreignKeyName: "historico_financeiro_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "historico_financeiro_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_contrato"
            referencedColumns: ["contrato_id"]
          },
          {
            foreignKeyName: "historico_financeiro_usuario_responsavel_id_fkey"
            columns: ["usuario_responsavel_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      inter_conciliacao_fila: {
        Row: {
          consultado_em: string
          identificador: string
          invalido: boolean
          tipo: string
        }
        ComputedFields: never
        Insert: {
          consultado_em?: string
          identificador: string
          invalido?: boolean
          tipo: string
        }
        Update: {
          consultado_em?: string
          identificador?: string
          invalido?: boolean
          tipo?: string
        }
        Relationships: []
      }
      inter_oauth_tokens: {
        Row: {
          access_token: string
          expires_at: string
          gateway: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_token: string
          expires_at: string
          gateway: string
          updated_at?: string
        }
        Update: {
          access_token?: string
          expires_at?: string
          gateway?: string
          updated_at?: string
        }
        Relationships: []
      }
      inter_pix_webhook_events: {
        Row: {
          created_at: string
          e2e_id: string | null
          horario: string | null
          id: string
          payload: NonNullable<Json>
          processed: boolean
          txid: string
          valor: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          e2e_id?: string | null
          horario?: string | null
          id?: string
          payload: NonNullable<Json>
          processed?: boolean
          txid: string
          valor?: number | null
        }
        Update: {
          created_at?: string
          e2e_id?: string | null
          horario?: string | null
          id?: string
          payload?: NonNullable<Json>
          processed?: boolean
          txid?: string
          valor?: number | null
        }
        Relationships: []
      }
      inter_webhook_events: {
        Row: {
          codigo_solicitacao: string
          created_at: string
          data_hora_situacao: string
          id: string
          nosso_numero: string | null
          payload: NonNullable<Json>
          processed: boolean
          situacao: string
          txid: string | null
          valor_total_recebido: number | null
        }
        ComputedFields: never
        Insert: {
          codigo_solicitacao: string
          created_at?: string
          data_hora_situacao: string
          id?: string
          nosso_numero?: string | null
          payload: NonNullable<Json>
          processed?: boolean
          situacao: string
          txid?: string | null
          valor_total_recebido?: number | null
        }
        Update: {
          codigo_solicitacao?: string
          created_at?: string
          data_hora_situacao?: string
          id?: string
          nosso_numero?: string | null
          payload?: NonNullable<Json>
          processed?: boolean
          situacao?: string
          txid?: string | null
          valor_total_recebido?: number | null
        }
        Relationships: []
      }
      itens_contrato: {
        Row: {
          contrato_id: string
          created_at: string
          desconto: number | null
          id: string
          quantidade: number
          servico_id: string
          valor_total: number
          valor_unitario: number
        }
        ComputedFields: never
        Insert: {
          contrato_id: string
          created_at?: string
          desconto?: number | null
          id?: string
          quantidade?: number
          servico_id: string
          valor_total: number
          valor_unitario: number
        }
        Update: {
          contrato_id?: string
          created_at?: string
          desconto?: number | null
          id?: string
          quantidade?: number
          servico_id?: string
          valor_total?: number
          valor_unitario?: number
        }
        Relationships: [
          {
            foreignKeyName: "itens_contrato_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_contrato_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_contrato"
            referencedColumns: ["contrato_id"]
          },
          {
            foreignKeyName: "itens_contrato_servico_id_fkey"
            columns: ["servico_id"]
            isOneToOne: false
            referencedRelation: "catalogo_servicos"
            referencedColumns: ["id"]
          },
        ]
      }
      itens_proposta: {
        Row: {
          created_at: string
          desconto: number | null
          id: string
          proposta_id: string
          quantidade: number
          servico_id: string
          valor_total: number
          valor_unitario: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          desconto?: number | null
          id?: string
          proposta_id: string
          quantidade?: number
          servico_id: string
          valor_total: number
          valor_unitario: number
        }
        Update: {
          created_at?: string
          desconto?: number | null
          id?: string
          proposta_id?: string
          quantidade?: number
          servico_id?: string
          valor_total?: number
          valor_unitario?: number
        }
        Relationships: [
          {
            foreignKeyName: "itens_proposta_proposta_id_fkey"
            columns: ["proposta_id"]
            isOneToOne: false
            referencedRelation: "propostas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_proposta_servico_id_fkey"
            columns: ["servico_id"]
            isOneToOne: false
            referencedRelation: "catalogo_servicos"
            referencedColumns: ["id"]
          },
        ]
      }
      job_tentativas: {
        Row: {
          erro_detalhado: string | null
          executado_em: string
          id: string
          job_id: string
          tentativa_numero: number
        }
        ComputedFields: never
        Insert: {
          erro_detalhado?: string | null
          executado_em?: string
          id?: string
          job_id: string
          tentativa_numero: number
        }
        Update: {
          erro_detalhado?: string | null
          executado_em?: string
          id?: string
          job_id?: string
          tentativa_numero?: number
        }
        Relationships: [
          {
            foreignKeyName: "job_tentativas_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      jobs: {
        Row: {
          created_at: string
          empresa_operadora_id: string
          erro_ultimo: string | null
          id: string
          idempotency_key: string | null
          max_tentativas: number
          payload: NonNullable<Json>
          prioridade: number
          processed_at: string | null
          retry_at: string | null
          status: string
          tentativas: number
          tipo_job: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          empresa_operadora_id: string
          erro_ultimo?: string | null
          id?: string
          idempotency_key?: string | null
          max_tentativas?: number
          payload?: NonNullable<Json>
          prioridade?: number
          processed_at?: string | null
          retry_at?: string | null
          status?: string
          tentativas?: number
          tipo_job: string
        }
        Update: {
          created_at?: string
          empresa_operadora_id?: string
          erro_ultimo?: string | null
          id?: string
          idempotency_key?: string | null
          max_tentativas?: number
          payload?: NonNullable<Json>
          prioridade?: number
          processed_at?: string | null
          retry_at?: string | null
          status?: string
          tentativas?: number
          tipo_job?: string
        }
        Relationships: [
          {
            foreignKeyName: "jobs_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      launcher_apps_vistos: {
        Row: {
          aparelho: string
          empresa_operadora_id: string
          nome: string | null
          pacote: string
          visto_em: string
        }
        ComputedFields: never
        Insert: {
          aparelho: string
          empresa_operadora_id: string
          nome?: string | null
          pacote: string
          visto_em?: string
        }
        Update: {
          aparelho?: string
          empresa_operadora_id?: string
          nome?: string | null
          pacote?: string
          visto_em?: string
        }
        Relationships: []
      }
      launcher_configuracao: {
        Row: {
          apps_liberados: string[]
          apps_ocultos: string[]
          capa_media_id: string | null
          empresa_operadora_id: string
          fundo_cor: string | null
          minutos_de_uso_livre: number
          mostrar_clima: boolean
          mostrar_relogio: boolean
          mostrar_wifi: boolean
          segundos_para_abrir_player: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          apps_liberados?: string[]
          apps_ocultos?: string[]
          capa_media_id?: string | null
          empresa_operadora_id: string
          fundo_cor?: string | null
          minutos_de_uso_livre?: number
          mostrar_clima?: boolean
          mostrar_relogio?: boolean
          mostrar_wifi?: boolean
          segundos_para_abrir_player?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          apps_liberados?: string[]
          apps_ocultos?: string[]
          capa_media_id?: string | null
          empresa_operadora_id?: string
          fundo_cor?: string | null
          minutos_de_uso_livre?: number
          mostrar_clima?: boolean
          mostrar_relogio?: boolean
          mostrar_wifi?: boolean
          segundos_para_abrir_player?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "launcher_configuracao_capa_media_id_fkey"
            columns: ["capa_media_id"]
            isOneToOne: false
            referencedRelation: "media"
            referencedColumns: ["id"]
          },
        ]
      }
      launcher_fundo: {
        Row: {
          ativo: boolean
          created_at: string
          created_by: string | null
          duracao_s: number
          empresa_operadora_id: string
          id: string
          media_id: string
          ordem: number
          vitrine: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          duracao_s?: number
          empresa_operadora_id: string
          id?: string
          media_id: string
          ordem?: number
          vitrine?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          duracao_s?: number
          empresa_operadora_id?: string
          id?: string
          media_id?: string
          ordem?: number
          vitrine?: string
        }
        Relationships: [
          {
            foreignKeyName: "launcher_fundo_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "media"
            referencedColumns: ["id"]
          },
        ]
      }
      layout_zones: {
        Row: {
          altura: number
          anuncios_pagos: boolean
          audio: boolean
          created_at: string
          id: string
          largura: number
          layout_id: string
          modo_encaixe: string
          nome: string | null
          numero: number
          ordem_z: number
          playlist_id: string | null
          principal: boolean
          rotacao: number
          travada: boolean
          updated_at: string
          valor_anuncio: number | null
          visivel: boolean
          x: number
          y: number
        }
        ComputedFields: never
        Insert: {
          altura: number
          anuncios_pagos?: boolean
          audio?: boolean
          created_at?: string
          id?: string
          largura: number
          layout_id: string
          modo_encaixe?: string
          nome?: string | null
          numero: number
          ordem_z?: number
          playlist_id?: string | null
          principal?: boolean
          rotacao?: number
          travada?: boolean
          updated_at?: string
          valor_anuncio?: number | null
          visivel?: boolean
          x: number
          y: number
        }
        Update: {
          altura?: number
          anuncios_pagos?: boolean
          audio?: boolean
          created_at?: string
          id?: string
          largura?: number
          layout_id?: string
          modo_encaixe?: string
          nome?: string | null
          numero?: number
          ordem_z?: number
          playlist_id?: string | null
          principal?: boolean
          rotacao?: number
          travada?: boolean
          updated_at?: string
          valor_anuncio?: number | null
          visivel?: boolean
          x?: number
          y?: number
        }
        Relationships: [
          {
            foreignKeyName: "layout_zones_layout_id_fkey"
            columns: ["layout_id"]
            isOneToOne: false
            referencedRelation: "screen_layouts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "layout_zones_playlist_id_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["id"]
          },
        ]
      }
      locais: {
        Row: {
          created_at: string
          descricao: string | null
          id: string
          nome: string
          unidade_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          descricao?: string | null
          id?: string
          nome: string
          unidade_id: string
        }
        Update: {
          created_at?: string
          descricao?: string | null
          id?: string
          nome?: string
          unidade_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "locais_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      media: {
        Row: {
          aspect_ratio: string | null
          biblioteca: boolean
          codigo_publico: string | null
          created_at: string
          duration_ms: number | null
          file_hash: string | null
          file_path: string
          file_size: number
          file_type: string
          file_url: string
          id: string
          mime_type: string
          name: string
          processing_status: string | null
          thumbnail_url: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          aspect_ratio?: string | null
          biblioteca?: boolean
          codigo_publico?: string | null
          created_at?: string
          duration_ms?: number | null
          file_hash?: string | null
          file_path: string
          file_size: number
          file_type: string
          file_url: string
          id?: string
          mime_type: string
          name: string
          processing_status?: string | null
          thumbnail_url?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          aspect_ratio?: string | null
          biblioteca?: boolean
          codigo_publico?: string | null
          created_at?: string
          duration_ms?: number | null
          file_hash?: string | null
          file_path?: string
          file_size?: number
          file_type?: string
          file_url?: string
          id?: string
          mime_type?: string
          name?: string
          processing_status?: string | null
          thumbnail_url?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      medias: {
        Row: {
          checksum: string | null
          created_at: string | null
          duration_seconds: number | null
          file_size: number | null
          file_type: string | null
          file_url: string
          id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          checksum?: string | null
          created_at?: string | null
          duration_seconds?: number | null
          file_size?: number | null
          file_type?: string | null
          file_url: string
          id?: string
          title: string
        }
        Update: {
          checksum?: string | null
          created_at?: string | null
          duration_seconds?: number | null
          file_size?: number | null
          file_type?: string | null
          file_url?: string
          id?: string
          title?: string
        }
        Relationships: []
      }
      metas_representantes: {
        Row: {
          ano: number
          created_at: string
          empresa_operadora_id: string
          id: string
          mes: number
          representante_id: string
          status: string
          updated_at: string
          valor_meta: number
          valor_realizado: number
        }
        ComputedFields: never
        Insert: {
          ano?: number
          created_at?: string
          empresa_operadora_id: string
          id?: string
          mes: number
          representante_id: string
          status?: string
          updated_at?: string
          valor_meta?: number
          valor_realizado?: number
        }
        Update: {
          ano?: number
          created_at?: string
          empresa_operadora_id?: string
          id?: string
          mes?: number
          representante_id?: string
          status?: string
          updated_at?: string
          valor_meta?: number
          valor_realizado?: number
        }
        Relationships: [
          {
            foreignKeyName: "metas_representantes_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "metas_representantes_representante_id_fkey"
            columns: ["representante_id"]
            isOneToOne: false
            referencedRelation: "representantes"
            referencedColumns: ["id"]
          },
        ]
      }
      midia_aprovacoes: {
        Row: {
          created_at: string
          id: string
          midia_id: string
          motivo: string | null
          observacao: string | null
          status: string
          usuario_id: string | null
          versao_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          midia_id: string
          motivo?: string | null
          observacao?: string | null
          status: string
          usuario_id?: string | null
          versao_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          midia_id?: string
          motivo?: string | null
          observacao?: string | null
          status?: string
          usuario_id?: string | null
          versao_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "midia_aprovacoes_midia_id_fkey"
            columns: ["midia_id"]
            isOneToOne: false
            referencedRelation: "midias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "midia_aprovacoes_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "midia_aprovacoes_versao_id_fkey"
            columns: ["versao_id"]
            isOneToOne: false
            referencedRelation: "midia_versoes"
            referencedColumns: ["id"]
          },
        ]
      }
      midia_versoes: {
        Row: {
          biblioteca_midia_id: string
          created_at: string
          id: string
          numero_versao: number
          storage_url: string
        }
        ComputedFields: never
        Insert: {
          biblioteca_midia_id: string
          created_at?: string
          id?: string
          numero_versao: number
          storage_url: string
        }
        Update: {
          biblioteca_midia_id?: string
          created_at?: string
          id?: string
          numero_versao?: number
          storage_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "midia_versoes_biblioteca_midia_id_fkey"
            columns: ["biblioteca_midia_id"]
            isOneToOne: false
            referencedRelation: "biblioteca_midias"
            referencedColumns: ["id"]
          },
        ]
      }
      midias: {
        Row: {
          altura: number | null
          checksum: string | null
          created_at: string
          descricao: string | null
          duracao: number | null
          id: string
          largura: number | null
          mime_type: string
          nome: string
          object_key: string
          producao_id: string
          status: string
          tamanho: number
          tipo: string
          versao_atual: number
        }
        ComputedFields: never
        Insert: {
          altura?: number | null
          checksum?: string | null
          created_at?: string
          descricao?: string | null
          duracao?: number | null
          id?: string
          largura?: number | null
          mime_type: string
          nome: string
          object_key: string
          producao_id: string
          status?: string
          tamanho: number
          tipo: string
          versao_atual?: number
        }
        Update: {
          altura?: number | null
          checksum?: string | null
          created_at?: string
          descricao?: string | null
          duracao?: number | null
          id?: string
          largura?: number | null
          mime_type?: string
          nome?: string
          object_key?: string
          producao_id?: string
          status?: string
          tamanho?: number
          tipo?: string
          versao_atual?: number
        }
        Relationships: [
          {
            foreignKeyName: "midias_producao_id_fkey"
            columns: ["producao_id"]
            isOneToOne: false
            referencedRelation: "producoes"
            referencedColumns: ["id"]
          },
        ]
      }
      mobile_checkins: {
        Row: {
          created_by: string
          data_hora: string
          empresa_operadora_id: string
          id: string
          latitude: number | null
          longitude: number | null
          screen_id: string | null
          status: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          created_by: string
          data_hora?: string
          empresa_operadora_id: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          screen_id?: string | null
          status?: string
          tipo: string
        }
        Update: {
          created_by?: string
          data_hora?: string
          empresa_operadora_id?: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          screen_id?: string | null
          status?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "mobile_checkins_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mobile_checkins_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_tela"
            referencedColumns: ["tela_id"]
          },
          {
            foreignKeyName: "mobile_checkins_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "screens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mobile_checkins_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "vw_offline_screens"
            referencedColumns: ["id"]
          },
        ]
      }
      mobile_fotos: {
        Row: {
          categoria: string | null
          checkin_id: string
          created_at: string
          id: string
          media_id: string
        }
        ComputedFields: never
        Insert: {
          categoria?: string | null
          checkin_id: string
          created_at?: string
          id?: string
          media_id: string
        }
        Update: {
          categoria?: string | null
          checkin_id?: string
          created_at?: string
          id?: string
          media_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mobile_fotos_checkin_id_fkey"
            columns: ["checkin_id"]
            isOneToOne: false
            referencedRelation: "mobile_checkins"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mobile_fotos_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "medias"
            referencedColumns: ["id"]
          },
        ]
      }
      mobile_visitas: {
        Row: {
          created_at: string
          data_agendada: string
          empresa_operadora_id: string
          id: string
          screen_id: string | null
          status: string
          tecnico_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_agendada: string
          empresa_operadora_id: string
          id?: string
          screen_id?: string | null
          status?: string
          tecnico_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          data_agendada?: string
          empresa_operadora_id?: string
          id?: string
          screen_id?: string | null
          status?: string
          tecnico_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "mobile_visitas_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mobile_visitas_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_tela"
            referencedColumns: ["tela_id"]
          },
          {
            foreignKeyName: "mobile_visitas_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "screens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mobile_visitas_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "vw_offline_screens"
            referencedColumns: ["id"]
          },
        ]
      }
      monitoring_logs: {
        Row: {
          app_version: string | null
          battery_level: number | null
          cpu_temp: number | null
          created_at: string | null
          id: string
          is_charging: boolean | null
          ram_used_mb: number | null
          screen_id: string
          screenshot_url: string | null
          storage_used_mb: number | null
        }
        ComputedFields: never
        Insert: {
          app_version?: string | null
          battery_level?: number | null
          cpu_temp?: number | null
          created_at?: string | null
          id?: string
          is_charging?: boolean | null
          ram_used_mb?: number | null
          screen_id: string
          screenshot_url?: string | null
          storage_used_mb?: number | null
        }
        Update: {
          app_version?: string | null
          battery_level?: number | null
          cpu_temp?: number | null
          created_at?: string | null
          id?: string
          is_charging?: boolean | null
          ram_used_mb?: number | null
          screen_id?: string
          screenshot_url?: string | null
          storage_used_mb?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "monitoring_logs_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_tela"
            referencedColumns: ["tela_id"]
          },
          {
            foreignKeyName: "monitoring_logs_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "screens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "monitoring_logs_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "vw_offline_screens"
            referencedColumns: ["id"]
          },
        ]
      }
      noc_alerts: {
        Row: {
          created_at: string
          empresa_operadora_id: string | null
          id: string
          mensagem: string
          nivel: string
          player_id: string | null
          resolvido: boolean
          resolvido_em: string | null
          resolvido_por: string | null
          screen_id: string | null
          tipo_alerta: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          empresa_operadora_id?: string | null
          id?: string
          mensagem: string
          nivel?: string
          player_id?: string | null
          resolvido?: boolean
          resolvido_em?: string | null
          resolvido_por?: string | null
          screen_id?: string | null
          tipo_alerta: string
        }
        Update: {
          created_at?: string
          empresa_operadora_id?: string | null
          id?: string
          mensagem?: string
          nivel?: string
          player_id?: string | null
          resolvido?: boolean
          resolvido_em?: string | null
          resolvido_por?: string | null
          screen_id?: string | null
          tipo_alerta?: string
        }
        Relationships: [
          {
            foreignKeyName: "noc_alerts_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "noc_alerts_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_player"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "noc_alerts_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "noc_alerts_resolvido_por_fkey"
            columns: ["resolvido_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "noc_alerts_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_tela"
            referencedColumns: ["tela_id"]
          },
          {
            foreignKeyName: "noc_alerts_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "screens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "noc_alerts_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "vw_offline_screens"
            referencedColumns: ["id"]
          },
        ]
      }
      notas_fiscais: {
        Row: {
          aliquota_iss: number
          cliente_id: string
          cofins: number
          contrato_id: string | null
          created_at: string
          empresa_operadora_id: string
          id: string
          numero_nfse: string | null
          numero_rps: number | null
          pdf_object_key: string | null
          pis: number
          status: string
          valor_iss: number
          valor_servicos: number
          xml_object_key: string | null
        }
        ComputedFields: never
        Insert: {
          aliquota_iss?: number
          cliente_id: string
          cofins?: number
          contrato_id?: string | null
          created_at?: string
          empresa_operadora_id: string
          id?: string
          numero_nfse?: string | null
          numero_rps?: number | null
          pdf_object_key?: string | null
          pis?: number
          status?: string
          valor_iss?: number
          valor_servicos: number
          xml_object_key?: string | null
        }
        Update: {
          aliquota_iss?: number
          cliente_id?: string
          cofins?: number
          contrato_id?: string | null
          created_at?: string
          empresa_operadora_id?: string
          id?: string
          numero_nfse?: string | null
          numero_rps?: number | null
          pdf_object_key?: string | null
          pis?: number
          status?: string
          valor_iss?: number
          valor_servicos?: number
          xml_object_key?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notas_fiscais_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notas_fiscais_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "notas_fiscais_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notas_fiscais_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_contrato"
            referencedColumns: ["contrato_id"]
          },
          {
            foreignKeyName: "notas_fiscais_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      notificacoes_central: {
        Row: {
          canal: string
          created_at: string
          destinatario_contato: string | null
          dispensada_em: string | null
          empresa_operadora_id: string
          entidade_relacionada_id: string | null
          entidade_relacionada_tipo: string | null
          enviado_em: string | null
          erro_mensagem: string | null
          id: string
          lida: boolean
          lida_em: string | null
          mensagem: string
          prioridade: string
          resolvida_em: string | null
          rota_destino: string | null
          severidade: string
          status_envio: string
          status_notificacao: string
          tipo_evento: string
          titulo: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          canal: string
          created_at?: string
          destinatario_contato?: string | null
          dispensada_em?: string | null
          empresa_operadora_id: string
          entidade_relacionada_id?: string | null
          entidade_relacionada_tipo?: string | null
          enviado_em?: string | null
          erro_mensagem?: string | null
          id?: string
          lida?: boolean
          lida_em?: string | null
          mensagem: string
          prioridade?: string
          resolvida_em?: string | null
          rota_destino?: string | null
          severidade?: string
          status_envio?: string
          status_notificacao?: string
          tipo_evento: string
          titulo: string
          usuario_id: string
        }
        Update: {
          canal?: string
          created_at?: string
          destinatario_contato?: string | null
          dispensada_em?: string | null
          empresa_operadora_id?: string
          entidade_relacionada_id?: string | null
          entidade_relacionada_tipo?: string | null
          enviado_em?: string | null
          erro_mensagem?: string | null
          id?: string
          lida?: boolean
          lida_em?: string | null
          mensagem?: string
          prioridade?: string
          resolvida_em?: string | null
          rota_destino?: string | null
          severidade?: string
          status_envio?: string
          status_notificacao?: string
          tipo_evento?: string
          titulo?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notificacoes_central_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notificacoes_central_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      oferta_itens: {
        Row: {
          created_at: string
          desconto_porcentagem: number
          destaque: boolean
          id: string
          oferta_id: string
          preco_oferta: number
          preco_original: number
          produto_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          desconto_porcentagem?: number
          destaque?: boolean
          id?: string
          oferta_id: string
          preco_oferta: number
          preco_original: number
          produto_id: string
        }
        Update: {
          created_at?: string
          desconto_porcentagem?: number
          destaque?: boolean
          id?: string
          oferta_id?: string
          preco_oferta?: number
          preco_original?: number
          produto_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "oferta_itens_oferta_id_fkey"
            columns: ["oferta_id"]
            isOneToOne: false
            referencedRelation: "ofertas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "oferta_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      ofertas: {
        Row: {
          canal: string
          cliente_id: string
          created_at: string
          created_by: string | null
          criada_por_ia: boolean
          data_fim: string
          data_inicio: string
          descricao: string | null
          destaque: boolean
          empresa_operadora_id: string
          id: string
          status: string
          titulo: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          canal?: string
          cliente_id: string
          created_at?: string
          created_by?: string | null
          criada_por_ia?: boolean
          data_fim: string
          data_inicio: string
          descricao?: string | null
          destaque?: boolean
          empresa_operadora_id: string
          id?: string
          status?: string
          titulo: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          canal?: string
          cliente_id?: string
          created_at?: string
          created_by?: string | null
          criada_por_ia?: boolean
          data_fim?: string
          data_inicio?: string
          descricao?: string | null
          destaque?: boolean
          empresa_operadora_id?: string
          id?: string
          status?: string
          titulo?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ofertas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ofertas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "ofertas_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ofertas_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ofertas_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_sessoes: {
        Row: {
          cliente_id: string | null
          created_at: string
          dados: NonNullable<Json>
          empresa_operadora_id: string
          id: string
          modalidade: string | null
          status: string
          step: string
          updated_at: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          cliente_id?: string | null
          created_at?: string
          dados?: NonNullable<Json>
          empresa_operadora_id: string
          id?: string
          modalidade?: string | null
          status?: string
          step?: string
          updated_at?: string
          usuario_id: string
        }
        Update: {
          cliente_id?: string | null
          created_at?: string
          dados?: NonNullable<Json>
          empresa_operadora_id?: string
          id?: string
          modalidade?: string | null
          status?: string
          step?: string
          updated_at?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_sessoes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "onboarding_sessoes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "onboarding_sessoes_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "onboarding_sessoes_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      operacao_alertas: {
        Row: {
          created_at: string
          id: string
          mensagem: string
          nivel: string
          operacao_id: string
          player_id: string | null
          resolvido: boolean
          resolvido_em: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          mensagem: string
          nivel?: string
          operacao_id: string
          player_id?: string | null
          resolvido?: boolean
          resolvido_em?: string | null
          tipo: string
        }
        Update: {
          created_at?: string
          id?: string
          mensagem?: string
          nivel?: string
          operacao_id?: string
          player_id?: string | null
          resolvido?: boolean
          resolvido_em?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "operacao_alertas_operacao_id_fkey"
            columns: ["operacao_id"]
            isOneToOne: false
            referencedRelation: "operacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "operacao_alertas_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_player"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "operacao_alertas_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      operacao_auditoria: {
        Row: {
          created_at: string
          detalhes: Json | null
          evento: string
          id: string
          operacao_id: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detalhes?: Json | null
          evento: string
          id?: string
          operacao_id: string
          usuario_id?: string | null
        }
        Update: {
          created_at?: string
          detalhes?: Json | null
          evento?: string
          id?: string
          operacao_id?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "operacao_auditoria_operacao_id_fkey"
            columns: ["operacao_id"]
            isOneToOne: false
            referencedRelation: "operacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "operacao_auditoria_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      operacao_logs: {
        Row: {
          created_at: string
          detalhes: Json | null
          id: string
          mensagem: string
          operacao_id: string
          player_id: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detalhes?: Json | null
          id?: string
          mensagem: string
          operacao_id: string
          player_id?: string | null
          tipo: string
        }
        Update: {
          created_at?: string
          detalhes?: Json | null
          id?: string
          mensagem?: string
          operacao_id?: string
          player_id?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "operacao_logs_operacao_id_fkey"
            columns: ["operacao_id"]
            isOneToOne: false
            referencedRelation: "operacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "operacao_logs_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_player"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "operacao_logs_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      operacao_metricas: {
        Row: {
          created_at: string
          disponibilidade_porcentagem: number
          downtime_segundos: number
          id: string
          operacao_id: string
          quantidade_exibicoes: number
          taxa_falhas: number
          tempo_total_exibido_segundos: number
          uptime_segundos: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          disponibilidade_porcentagem?: number
          downtime_segundos?: number
          id?: string
          operacao_id: string
          quantidade_exibicoes?: number
          taxa_falhas?: number
          tempo_total_exibido_segundos?: number
          uptime_segundos?: number
        }
        Update: {
          created_at?: string
          disponibilidade_porcentagem?: number
          downtime_segundos?: number
          id?: string
          operacao_id?: string
          quantidade_exibicoes?: number
          taxa_falhas?: number
          tempo_total_exibido_segundos?: number
          uptime_segundos?: number
        }
        Relationships: [
          {
            foreignKeyName: "operacao_metricas_operacao_id_fkey"
            columns: ["operacao_id"]
            isOneToOne: false
            referencedRelation: "operacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      operacao_players: {
        Row: {
          created_at: string
          id: string
          is_online: boolean
          operacao_id: string
          player_id: string | null
          ultima_sincronizacao: string
          ultimo_erro: string | null
          ultimo_heartbeat: string
          versao_app: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_online?: boolean
          operacao_id: string
          player_id?: string | null
          ultima_sincronizacao?: string
          ultimo_erro?: string | null
          ultimo_heartbeat?: string
          versao_app?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          is_online?: boolean
          operacao_id?: string
          player_id?: string | null
          ultima_sincronizacao?: string
          ultimo_erro?: string | null
          ultimo_heartbeat?: string
          versao_app?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "operacao_players_operacao_id_fkey"
            columns: ["operacao_id"]
            isOneToOne: false
            referencedRelation: "operacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "operacao_players_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_player"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "operacao_players_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      operacoes: {
        Row: {
          agendamento_id: string
          created_at: string
          empresa_operadora_id: string
          fim_execucao: string | null
          health_status: string
          id: string
          inicio_execucao: string
          pedido_insercao_id: string | null
          producao_id: string | null
          status: string
          ultima_exibicao: string | null
          ultima_sincronizacao: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agendamento_id: string
          created_at?: string
          empresa_operadora_id: string
          fim_execucao?: string | null
          health_status?: string
          id?: string
          inicio_execucao?: string
          pedido_insercao_id?: string | null
          producao_id?: string | null
          status?: string
          ultima_exibicao?: string | null
          ultima_sincronizacao?: string
          updated_at?: string
        }
        Update: {
          agendamento_id?: string
          created_at?: string
          empresa_operadora_id?: string
          fim_execucao?: string | null
          health_status?: string
          id?: string
          inicio_execucao?: string
          pedido_insercao_id?: string | null
          producao_id?: string | null
          status?: string
          ultima_exibicao?: string | null
          ultima_sincronizacao?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "operacoes_agendamento_id_fkey"
            columns: ["agendamento_id"]
            isOneToOne: false
            referencedRelation: "agendamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "operacoes_agendamento_id_fkey"
            columns: ["agendamento_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_campanha"
            referencedColumns: ["agendamento_id"]
          },
          {
            foreignKeyName: "operacoes_agendamento_id_fkey"
            columns: ["agendamento_id"]
            isOneToOne: false
            referencedRelation: "dw_fact_exibicao"
            referencedColumns: ["agendamento_id"]
          },
          {
            foreignKeyName: "operacoes_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "operacoes_pedido_insercao_id_fkey"
            columns: ["pedido_insercao_id"]
            isOneToOne: false
            referencedRelation: "pedidos_insercao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "operacoes_producao_id_fkey"
            columns: ["producao_id"]
            isOneToOne: false
            referencedRelation: "producoes"
            referencedColumns: ["id"]
          },
        ]
      }
      ordens_producao: {
        Row: {
          cliente_id: string | null
          contrato_id: string
          created_at: string
          created_by: string | null
          data_prazo: string | null
          deleted_at: string | null
          deleted_by: string | null
          descricao: string | null
          designer_id: string | null
          empresa_operadora_id: string
          id: string
          numero_op: string
          operador_id: string | null
          pedido_insercao_id: string | null
          prioridade: string
          status: string
          titulo: string
          updated_at: string
          updated_by: string | null
          versao_atual: number
        }
        ComputedFields: never
        Insert: {
          cliente_id?: string | null
          contrato_id: string
          created_at?: string
          created_by?: string | null
          data_prazo?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          descricao?: string | null
          designer_id?: string | null
          empresa_operadora_id: string
          id?: string
          numero_op: string
          operador_id?: string | null
          pedido_insercao_id?: string | null
          prioridade?: string
          status?: string
          titulo?: string
          updated_at?: string
          updated_by?: string | null
          versao_atual?: number
        }
        Update: {
          cliente_id?: string | null
          contrato_id?: string
          created_at?: string
          created_by?: string | null
          data_prazo?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          descricao?: string | null
          designer_id?: string | null
          empresa_operadora_id?: string
          id?: string
          numero_op?: string
          operador_id?: string | null
          pedido_insercao_id?: string | null
          prioridade?: string
          status?: string
          titulo?: string
          updated_at?: string
          updated_by?: string | null
          versao_atual?: number
        }
        Relationships: [
          {
            foreignKeyName: "ordens_producao_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_producao_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "ordens_producao_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_producao_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_contrato"
            referencedColumns: ["contrato_id"]
          },
          {
            foreignKeyName: "ordens_producao_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_producao_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_producao_designer_id_fkey"
            columns: ["designer_id"]
            isOneToOne: false
            referencedRelation: "designers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_producao_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_producao_operador_id_fkey"
            columns: ["operador_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_producao_pedido_insercao_id_fkey"
            columns: ["pedido_insercao_id"]
            isOneToOne: false
            referencedRelation: "pedidos_insercao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_producao_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          cnpj: string | null
          created_at: string | null
          id: string
          name: string
          status: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          cnpj?: string | null
          created_at?: string | null
          id?: string
          name: string
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          cnpj?: string | null
          created_at?: string | null
          id?: string
          name?: string
          status?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      pagamentos: {
        Row: {
          cobranca_id: string | null
          conta_receber_id: string | null
          contrato_id: string | null
          created_at: string
          created_by: string | null
          data_liquidacao: string
          empresa_operadora_id: string | null
          id: string
          meio_pagamento: string
          transacao_id_externo: string | null
          valor_pago: number
        }
        ComputedFields: never
        Insert: {
          cobranca_id?: string | null
          conta_receber_id?: string | null
          contrato_id?: string | null
          created_at?: string
          created_by?: string | null
          data_liquidacao?: string
          empresa_operadora_id?: string | null
          id?: string
          meio_pagamento: string
          transacao_id_externo?: string | null
          valor_pago: number
        }
        Update: {
          cobranca_id?: string | null
          conta_receber_id?: string | null
          contrato_id?: string | null
          created_at?: string
          created_by?: string | null
          data_liquidacao?: string
          empresa_operadora_id?: string | null
          id?: string
          meio_pagamento?: string
          transacao_id_externo?: string | null
          valor_pago?: number
        }
        Relationships: [
          {
            foreignKeyName: "pagamentos_cobranca_id_fkey"
            columns: ["cobranca_id"]
            isOneToOne: false
            referencedRelation: "cobrancas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagamentos_conta_receber_id_fkey"
            columns: ["conta_receber_id"]
            isOneToOne: false
            referencedRelation: "contas_receber"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagamentos_conta_receber_id_fkey"
            columns: ["conta_receber_id"]
            isOneToOne: false
            referencedRelation: "dw_fact_receita"
            referencedColumns: ["conta_receber_id"]
          },
          {
            foreignKeyName: "pagamentos_conta_receber_id_fkey"
            columns: ["conta_receber_id"]
            isOneToOne: false
            referencedRelation: "vw_cobranca_completa"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagamentos_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagamentos_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_contrato"
            referencedColumns: ["contrato_id"]
          },
          {
            foreignKeyName: "pagamentos_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagamentos_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      pedidos_insercao: {
        Row: {
          cliente_id: string | null
          contrato_id: string
          created_at: string
          created_by: string | null
          data_emissao: string
          deleted_at: string | null
          deleted_by: string | null
          descricao: string | null
          empresa_operadora_id: string
          fim_veiculacao: string
          id: string
          inicio_veiculacao: string
          numero_pi: string
          observacoes: string | null
          pdf_object_key: string | null
          pdf_url: string | null
          prioridade: string
          proposta_id: string | null
          quantidade_pecas: number
          responsavel_id: string | null
          status: string
          titulo: string
          updated_at: string
          updated_by: string | null
          versao_atual: number
        }
        ComputedFields: never
        Insert: {
          cliente_id?: string | null
          contrato_id: string
          created_at?: string
          created_by?: string | null
          data_emissao?: string
          deleted_at?: string | null
          deleted_by?: string | null
          descricao?: string | null
          empresa_operadora_id: string
          fim_veiculacao?: string
          id?: string
          inicio_veiculacao?: string
          numero_pi: string
          observacoes?: string | null
          pdf_object_key?: string | null
          pdf_url?: string | null
          prioridade?: string
          proposta_id?: string | null
          quantidade_pecas?: number
          responsavel_id?: string | null
          status?: string
          titulo?: string
          updated_at?: string
          updated_by?: string | null
          versao_atual?: number
        }
        Update: {
          cliente_id?: string | null
          contrato_id?: string
          created_at?: string
          created_by?: string | null
          data_emissao?: string
          deleted_at?: string | null
          deleted_by?: string | null
          descricao?: string | null
          empresa_operadora_id?: string
          fim_veiculacao?: string
          id?: string
          inicio_veiculacao?: string
          numero_pi?: string
          observacoes?: string | null
          pdf_object_key?: string | null
          pdf_url?: string | null
          prioridade?: string
          proposta_id?: string | null
          quantidade_pecas?: number
          responsavel_id?: string | null
          status?: string
          titulo?: string
          updated_at?: string
          updated_by?: string | null
          versao_atual?: number
        }
        Relationships: [
          {
            foreignKeyName: "pedidos_insercao_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_insercao_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "pedidos_insercao_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_insercao_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_contrato"
            referencedColumns: ["contrato_id"]
          },
          {
            foreignKeyName: "pedidos_insercao_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_insercao_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_insercao_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_insercao_proposta_id_fkey"
            columns: ["proposta_id"]
            isOneToOne: false
            referencedRelation: "propostas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_insercao_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_insercao_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      pedidos_insercao_versoes: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          numero_versao: number
          pdf_url: string | null
          pedidos_insercao_id: string
          snapshot_dados: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          numero_versao: number
          pdf_url?: string | null
          pedidos_insercao_id: string
          snapshot_dados: NonNullable<Json>
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          numero_versao?: number
          pdf_url?: string | null
          pedidos_insercao_id?: string
          snapshot_dados?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "pedidos_insercao_versoes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_insercao_versoes_pedidos_insercao_id_fkey"
            columns: ["pedidos_insercao_id"]
            isOneToOne: false
            referencedRelation: "pedidos_insercao"
            referencedColumns: ["id"]
          },
        ]
      }
      perfis: {
        Row: {
          ativo: boolean
          created_at: string
          descricao: string | null
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          id?: string
          nome: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          id?: string
          nome?: string
        }
        Relationships: []
      }
      permissions: {
        Row: {
          code: string
          created_at: string | null
          description: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string | null
          description?: string | null
          id?: string
        }
        Update: {
          code?: string
          created_at?: string | null
          description?: string | null
          id?: string
        }
        Relationships: []
      }
      permissoes_usuarios: {
        Row: {
          concedida_por: string | null
          created_at: string
          empresa_operadora_id: string
          id: string
          permissao: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          concedida_por?: string | null
          created_at?: string
          empresa_operadora_id: string
          id?: string
          permissao: string
          usuario_id: string
        }
        Update: {
          concedida_por?: string | null
          created_at?: string
          empresa_operadora_id?: string
          id?: string
          permissao?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "permissoes_usuarios_concedida_por_fkey"
            columns: ["concedida_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "permissoes_usuarios_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "permissoes_usuarios_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      pi_auditoria: {
        Row: {
          created_at: string
          detalhes: Json | null
          evento: string
          id: string
          pi_id: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detalhes?: Json | null
          evento: string
          id?: string
          pi_id: string
          usuario_id?: string | null
        }
        Update: {
          created_at?: string
          detalhes?: Json | null
          evento?: string
          id?: string
          pi_id?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pi_auditoria_pi_id_fkey"
            columns: ["pi_id"]
            isOneToOne: false
            referencedRelation: "pedidos_insercao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pi_auditoria_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      pi_historico: {
        Row: {
          created_at: string
          descricao: string
          id: string
          pi_id: string
          status_anterior: string | null
          status_novo: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          descricao: string
          id?: string
          pi_id: string
          status_anterior?: string | null
          status_novo: string
          usuario_id?: string | null
        }
        Update: {
          created_at?: string
          descricao?: string
          id?: string
          pi_id?: string
          status_anterior?: string | null
          status_novo?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pi_historico_pi_id_fkey"
            columns: ["pi_id"]
            isOneToOne: false
            referencedRelation: "pedidos_insercao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pi_historico_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      pi_locais: {
        Row: {
          created_at: string
          empresa_id: string | null
          id: string
          pi_id: string
          player_id: string | null
          playlist_id: string | null
          tela_id: string | null
          unidade_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          empresa_id?: string | null
          id?: string
          pi_id: string
          player_id?: string | null
          playlist_id?: string | null
          tela_id?: string | null
          unidade_id?: string | null
        }
        Update: {
          created_at?: string
          empresa_id?: string | null
          id?: string
          pi_id?: string
          player_id?: string | null
          playlist_id?: string | null
          tela_id?: string | null
          unidade_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pi_locais_pi_id_fkey"
            columns: ["pi_id"]
            isOneToOne: false
            referencedRelation: "pedidos_insercao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pi_locais_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_player"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "pi_locais_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pi_locais_tela_id_fkey"
            columns: ["tela_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_tela"
            referencedColumns: ["tela_id"]
          },
          {
            foreignKeyName: "pi_locais_tela_id_fkey"
            columns: ["tela_id"]
            isOneToOne: false
            referencedRelation: "screens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pi_locais_tela_id_fkey"
            columns: ["tela_id"]
            isOneToOne: false
            referencedRelation: "vw_offline_screens"
            referencedColumns: ["id"]
          },
        ]
      }
      pi_observacoes: {
        Row: {
          conteudo: string
          created_at: string
          id: string
          pi_id: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          conteudo: string
          created_at?: string
          id?: string
          pi_id: string
          usuario_id?: string | null
        }
        Update: {
          conteudo?: string
          created_at?: string
          id?: string
          pi_id?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pi_observacoes_pi_id_fkey"
            columns: ["pi_id"]
            isOneToOne: false
            referencedRelation: "pedidos_insercao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pi_observacoes_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      pix_cobrancas: {
        Row: {
          conta_receber_id: string
          created_at: string
          created_by: string | null
          deleted_at: string | null
          empresa_operadora_id: string
          expiracao: number
          gateway: string
          id: string
          imagem_qrcode: string | null
          payload: string | null
          qrcode: string | null
          status: string
          txid: string
          updated_at: string
          updated_by: string | null
          valor: number
        }
        ComputedFields: never
        Insert: {
          conta_receber_id: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          empresa_operadora_id: string
          expiracao?: number
          gateway?: string
          id?: string
          imagem_qrcode?: string | null
          payload?: string | null
          qrcode?: string | null
          status?: string
          txid: string
          updated_at?: string
          updated_by?: string | null
          valor: number
        }
        Update: {
          conta_receber_id?: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          empresa_operadora_id?: string
          expiracao?: number
          gateway?: string
          id?: string
          imagem_qrcode?: string | null
          payload?: string | null
          qrcode?: string | null
          status?: string
          txid?: string
          updated_at?: string
          updated_by?: string | null
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "pix_cobrancas_conta_receber_id_fkey"
            columns: ["conta_receber_id"]
            isOneToOne: false
            referencedRelation: "contas_receber"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pix_cobrancas_conta_receber_id_fkey"
            columns: ["conta_receber_id"]
            isOneToOne: false
            referencedRelation: "dw_fact_receita"
            referencedColumns: ["conta_receber_id"]
          },
          {
            foreignKeyName: "pix_cobrancas_conta_receber_id_fkey"
            columns: ["conta_receber_id"]
            isOneToOne: false
            referencedRelation: "vw_cobranca_completa"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pix_cobrancas_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pix_cobrancas_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pix_cobrancas_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      plano_contas: {
        Row: {
          codigo: string
          created_at: string
          id: string
          nivel: number
          nome: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          codigo: string
          created_at?: string
          id?: string
          nivel?: number
          nome: string
          tipo: string
        }
        Update: {
          codigo?: string
          created_at?: string
          id?: string
          nivel?: number
          nome?: string
          tipo?: string
        }
        Relationships: []
      }
      planos: {
        Row: {
          ativo: boolean
          created_at: string
          desconto_porcentagem: number
          duracao_meses: number
          empresa_operadora_id: string
          id: string
          nome: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          desconto_porcentagem?: number
          duracao_meses: number
          empresa_operadora_id: string
          id?: string
          nome: string
          tipo: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          desconto_porcentagem?: number
          duracao_meses?: number
          empresa_operadora_id?: string
          id?: string
          nome?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "planos_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      playback_logs: {
        Row: {
          agendamento_id: string | null
          campanha_id: string | null
          contrato_id: string | null
          duracao_real_ms: number | null
          duracao_segundos: number | null
          duration: number | null
          empresa_operadora_id: string | null
          ended_at: string | null
          error_message: string | null
          event_id: string | null
          hash: string | null
          id: string
          media_id: string | null
          metadata: Json | null
          player_id: string | null
          playlist_id: string | null
          resultado: string
          screen_id: string
          signature: string | null
          started_at: string | null
          status: string | null
          zona_id: string | null
          zona_numero: number | null
        }
        ComputedFields: never
        Insert: {
          agendamento_id?: string | null
          campanha_id?: string | null
          contrato_id?: string | null
          duracao_real_ms?: number | null
          duracao_segundos?: number | null
          duration?: number | null
          empresa_operadora_id?: string | null
          ended_at?: string | null
          error_message?: string | null
          event_id?: string | null
          hash?: string | null
          id?: string
          media_id?: string | null
          metadata?: Json | null
          player_id?: string | null
          playlist_id?: string | null
          resultado?: string
          screen_id: string
          signature?: string | null
          started_at?: string | null
          status?: string | null
          zona_id?: string | null
          zona_numero?: number | null
        }
        Update: {
          agendamento_id?: string | null
          campanha_id?: string | null
          contrato_id?: string | null
          duracao_real_ms?: number | null
          duracao_segundos?: number | null
          duration?: number | null
          empresa_operadora_id?: string | null
          ended_at?: string | null
          error_message?: string | null
          event_id?: string | null
          hash?: string | null
          id?: string
          media_id?: string | null
          metadata?: Json | null
          player_id?: string | null
          playlist_id?: string | null
          resultado?: string
          screen_id?: string
          signature?: string | null
          started_at?: string | null
          status?: string | null
          zona_id?: string | null
          zona_numero?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "playback_logs_agendamento_id_fkey"
            columns: ["agendamento_id"]
            isOneToOne: false
            referencedRelation: "agendamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playback_logs_agendamento_id_fkey"
            columns: ["agendamento_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_campanha"
            referencedColumns: ["agendamento_id"]
          },
          {
            foreignKeyName: "playback_logs_agendamento_id_fkey"
            columns: ["agendamento_id"]
            isOneToOne: false
            referencedRelation: "dw_fact_exibicao"
            referencedColumns: ["agendamento_id"]
          },
          {
            foreignKeyName: "playback_logs_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playback_logs_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_contrato"
            referencedColumns: ["contrato_id"]
          },
          {
            foreignKeyName: "playback_logs_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playback_logs_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_player"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "playback_logs_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playback_logs_playlist_id_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["id"]
          },
        ]
      }
      player_desempenho_video: {
        Row: {
          app_version: string | null
          created_at: string
          decodificador: string | null
          duracao_ms: number | null
          formato: string | null
          giro_por_software: boolean | null
          id: number
          max_perdidos_seguidos: number | null
          media_id: string | null
          midia: string | null
          modelo: string | null
          por_software: boolean | null
          quadros_esperados: number | null
          quadros_exibidos: number | null
          quadros_perdidos: number | null
          screen_id: string
          veredito: string | null
        }
        ComputedFields: never
        Insert: {
          app_version?: string | null
          created_at?: string
          decodificador?: string | null
          duracao_ms?: number | null
          formato?: string | null
          giro_por_software?: boolean | null
          id?: number
          max_perdidos_seguidos?: number | null
          media_id?: string | null
          midia?: string | null
          modelo?: string | null
          por_software?: boolean | null
          quadros_esperados?: number | null
          quadros_exibidos?: number | null
          quadros_perdidos?: number | null
          screen_id: string
          veredito?: string | null
        }
        Update: {
          app_version?: string | null
          created_at?: string
          decodificador?: string | null
          duracao_ms?: number | null
          formato?: string | null
          giro_por_software?: boolean | null
          id?: number
          max_perdidos_seguidos?: number | null
          media_id?: string | null
          midia?: string | null
          modelo?: string | null
          por_software?: boolean | null
          quadros_esperados?: number | null
          quadros_exibidos?: number | null
          quadros_perdidos?: number | null
          screen_id?: string
          veredito?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "player_desempenho_video_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_tela"
            referencedColumns: ["tela_id"]
          },
          {
            foreignKeyName: "player_desempenho_video_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "screens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_desempenho_video_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "vw_offline_screens"
            referencedColumns: ["id"]
          },
        ]
      }
      player_events: {
        Row: {
          created_at: string
          detalhes: Json | null
          empresa_operadora_id: string | null
          id: string
          player_id: string
          tipo_evento: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detalhes?: Json | null
          empresa_operadora_id?: string | null
          id?: string
          player_id: string
          tipo_evento: string
        }
        Update: {
          created_at?: string
          detalhes?: Json | null
          empresa_operadora_id?: string | null
          id?: string
          player_id?: string
          tipo_evento?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_events_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_events_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_player"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "player_events_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      player_heartbeats: {
        Row: {
          cpu_usage: number | null
          created_at: string
          empresa_operadora_id: string | null
          id: string
          ip_address: string | null
          memory_usage: number | null
          ping_at: string
          player_id: string | null
          screen_id: string | null
          status_ping: string
          storage_free_mb: number | null
          temp_celsius: number | null
          versao_app: string | null
        }
        ComputedFields: never
        Insert: {
          cpu_usage?: number | null
          created_at?: string
          empresa_operadora_id?: string | null
          id?: string
          ip_address?: string | null
          memory_usage?: number | null
          ping_at?: string
          player_id?: string | null
          screen_id?: string | null
          status_ping?: string
          storage_free_mb?: number | null
          temp_celsius?: number | null
          versao_app?: string | null
        }
        Update: {
          cpu_usage?: number | null
          created_at?: string
          empresa_operadora_id?: string | null
          id?: string
          ip_address?: string | null
          memory_usage?: number | null
          ping_at?: string
          player_id?: string | null
          screen_id?: string | null
          status_ping?: string
          storage_free_mb?: number | null
          temp_celsius?: number | null
          versao_app?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "player_heartbeats_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_heartbeats_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_player"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "player_heartbeats_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_heartbeats_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_tela"
            referencedColumns: ["tela_id"]
          },
          {
            foreignKeyName: "player_heartbeats_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "screens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_heartbeats_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "vw_offline_screens"
            referencedColumns: ["id"]
          },
        ]
      }
      player_historico_hardware: {
        Row: {
          equipamento_anterior_id: string | null
          equipamento_novo_id: string | null
          id: string
          motivo_troca: string
          tela_id: string
          trocado_em: string
          trocado_por_usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          equipamento_anterior_id?: string | null
          equipamento_novo_id?: string | null
          id?: string
          motivo_troca: string
          tela_id: string
          trocado_em?: string
          trocado_por_usuario_id?: string | null
        }
        Update: {
          equipamento_anterior_id?: string | null
          equipamento_novo_id?: string | null
          id?: string
          motivo_troca?: string
          tela_id?: string
          trocado_em?: string
          trocado_por_usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "player_historico_hardware_equipamento_anterior_id_fkey"
            columns: ["equipamento_anterior_id"]
            isOneToOne: false
            referencedRelation: "equipamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_historico_hardware_equipamento_novo_id_fkey"
            columns: ["equipamento_novo_id"]
            isOneToOne: false
            referencedRelation: "equipamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_historico_hardware_tela_id_fkey"
            columns: ["tela_id"]
            isOneToOne: false
            referencedRelation: "telas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_historico_hardware_trocado_por_usuario_id_fkey"
            columns: ["trocado_por_usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      player_telemetria: {
        Row: {
          cpu_usage: number | null
          espaco_disco_livre_mb: number | null
          id: string
          log_mensagem: string | null
          ping_timestamp: string
          player_id: string
          ram_usage: number | null
          status_conexao: string
        }
        ComputedFields: never
        Insert: {
          cpu_usage?: number | null
          espaco_disco_livre_mb?: number | null
          id?: string
          log_mensagem?: string | null
          ping_timestamp?: string
          player_id: string
          ram_usage?: number | null
          status_conexao: string
        }
        Update: {
          cpu_usage?: number | null
          espaco_disco_livre_mb?: number | null
          id?: string
          log_mensagem?: string | null
          ping_timestamp?: string
          player_id?: string
          ram_usage?: number | null
          status_conexao?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_telemetria_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_player"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "player_telemetria_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      players: {
        Row: {
          active_playlist_id: string | null
          cpu_usage: number | null
          created_at: string
          empresa_operadora_id: string
          equipamento_id: string | null
          id: string
          ip_address: string | null
          memory_usage: number | null
          player_key: string
          screen_id: string | null
          status_online: boolean
          storage_free_mb: number | null
          temp_celsius: number | null
          ultima_comunicacao: string | null
          updated_at: string
          versao_app: string
        }
        ComputedFields: never
        Insert: {
          active_playlist_id?: string | null
          cpu_usage?: number | null
          created_at?: string
          empresa_operadora_id: string
          equipamento_id?: string | null
          id?: string
          ip_address?: string | null
          memory_usage?: number | null
          player_key: string
          screen_id?: string | null
          status_online?: boolean
          storage_free_mb?: number | null
          temp_celsius?: number | null
          ultima_comunicacao?: string | null
          updated_at?: string
          versao_app: string
        }
        Update: {
          active_playlist_id?: string | null
          cpu_usage?: number | null
          created_at?: string
          empresa_operadora_id?: string
          equipamento_id?: string | null
          id?: string
          ip_address?: string | null
          memory_usage?: number | null
          player_key?: string
          screen_id?: string | null
          status_online?: boolean
          storage_free_mb?: number | null
          temp_celsius?: number | null
          ultima_comunicacao?: string | null
          updated_at?: string
          versao_app?: string
        }
        Relationships: [
          {
            foreignKeyName: "players_active_playlist_id_fkey"
            columns: ["active_playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "players_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "players_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: true
            referencedRelation: "equipamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "players_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_tela"
            referencedColumns: ["tela_id"]
          },
          {
            foreignKeyName: "players_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "screens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "players_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "vw_offline_screens"
            referencedColumns: ["id"]
          },
        ]
      }
      playlist_items: {
        Row: {
          biblioteca_pasta_id: string | null
          created_at: string
          days: number[] | null
          duration: number
          end_time: string | null
          external_link_id: string | null
          id: string
          media_id: string | null
          playlist_id: string
          position: number
          start_time: string | null
          widget_id: string | null
        }
        ComputedFields: never
        Insert: {
          biblioteca_pasta_id?: string | null
          created_at?: string
          days?: number[] | null
          duration?: number
          end_time?: string | null
          external_link_id?: string | null
          id?: string
          media_id?: string | null
          playlist_id: string
          position?: number
          start_time?: string | null
          widget_id?: string | null
        }
        Update: {
          biblioteca_pasta_id?: string | null
          created_at?: string
          days?: number[] | null
          duration?: number
          end_time?: string | null
          external_link_id?: string | null
          id?: string
          media_id?: string | null
          playlist_id?: string
          position?: number
          start_time?: string | null
          widget_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_playlist_items_external_link"
            columns: ["external_link_id"]
            isOneToOne: false
            referencedRelation: "external_links"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_playlist_items_media"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "media"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_playlist_items_widget"
            columns: ["widget_id"]
            isOneToOne: false
            referencedRelation: "widgets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playlist_items_biblioteca_pasta_id_fkey"
            columns: ["biblioteca_pasta_id"]
            isOneToOne: false
            referencedRelation: "biblioteca_pastas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playlist_items_external_link_id_fkey"
            columns: ["external_link_id"]
            isOneToOne: false
            referencedRelation: "external_links"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playlist_items_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "media"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playlist_items_playlist_id_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playlist_items_widget_id_fkey"
            columns: ["widget_id"]
            isOneToOne: false
            referencedRelation: "widgets"
            referencedColumns: ["id"]
          },
        ]
      }
      playlist_midia_preco_padrao: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          empresa_operadora_id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          empresa_operadora_id: string
          valor: number
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          empresa_operadora_id?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "playlist_midia_preco_padrao_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: true
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      playlist_publicacoes: {
        Row: {
          cliente_id: string
          created_at: string
          empresa_operadora_id: string
          id: string
          playlist_cliente_id: string
          playlist_player_id: string
          ponto_id: string
          published_by: string | null
          screen_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          created_at?: string
          empresa_operadora_id: string
          id?: string
          playlist_cliente_id: string
          playlist_player_id: string
          ponto_id: string
          published_by?: string | null
          screen_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          cliente_id?: string
          created_at?: string
          empresa_operadora_id?: string
          id?: string
          playlist_cliente_id?: string
          playlist_player_id?: string
          ponto_id?: string
          published_by?: string | null
          screen_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "playlist_publicacoes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playlist_publicacoes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "playlist_publicacoes_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playlist_publicacoes_playlist_cliente_id_fkey"
            columns: ["playlist_cliente_id"]
            isOneToOne: false
            referencedRelation: "playlists_cliente"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playlist_publicacoes_playlist_player_id_fkey"
            columns: ["playlist_player_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playlist_publicacoes_ponto_id_fkey"
            columns: ["ponto_id"]
            isOneToOne: false
            referencedRelation: "pontos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playlist_publicacoes_published_by_fkey"
            columns: ["published_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playlist_publicacoes_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_tela"
            referencedColumns: ["tela_id"]
          },
          {
            foreignKeyName: "playlist_publicacoes_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "screens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playlist_publicacoes_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "vw_offline_screens"
            referencedColumns: ["id"]
          },
        ]
      }
      playlists: {
        Row: {
          audio_enabled: boolean
          codigo_publico: string | null
          company_id: string | null
          cover_url: string | null
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          last_modified: string | null
          name: string
          resolution: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          audio_enabled?: boolean
          codigo_publico?: string | null
          company_id?: string | null
          cover_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          last_modified?: string | null
          name: string
          resolution?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          audio_enabled?: boolean
          codigo_publico?: string | null
          company_id?: string | null
          cover_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          last_modified?: string | null
          name?: string
          resolution?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      playlists_cliente: {
        Row: {
          cliente_id: string
          created_at: string
          created_by: string | null
          descricao: string | null
          empresa_operadora_id: string
          id: string
          nome: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          empresa_operadora_id: string
          id?: string
          nome: string
          status?: string
          updated_at?: string
        }
        Update: {
          cliente_id?: string
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          empresa_operadora_id?: string
          id?: string
          nome?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "playlists_cliente_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playlists_cliente_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "playlists_cliente_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playlists_cliente_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      ponto_anuncios: {
        Row: {
          asset_id: string
          ativado_em: string | null
          campanha_id: string | null
          cliente_id: string
          cobranca_id: string | null
          created_at: string
          created_by: string | null
          empresa_operadora_id: string
          id: string
          media_id: string
          motivo: string | null
          origem: string
          ponto_id: string
          status: string
          telas: string[] | null
          updated_at: string
          valido_ate: string | null
          valor_mensal: number | null
          zona_numero: number | null
        }
        ComputedFields: never
        Insert: {
          asset_id: string
          ativado_em?: string | null
          campanha_id?: string | null
          cliente_id: string
          cobranca_id?: string | null
          created_at?: string
          created_by?: string | null
          empresa_operadora_id: string
          id?: string
          media_id: string
          motivo?: string | null
          origem?: string
          ponto_id: string
          status?: string
          telas?: string[] | null
          updated_at?: string
          valido_ate?: string | null
          valor_mensal?: number | null
          zona_numero?: number | null
        }
        Update: {
          asset_id?: string
          ativado_em?: string | null
          campanha_id?: string | null
          cliente_id?: string
          cobranca_id?: string | null
          created_at?: string
          created_by?: string | null
          empresa_operadora_id?: string
          id?: string
          media_id?: string
          motivo?: string | null
          origem?: string
          ponto_id?: string
          status?: string
          telas?: string[] | null
          updated_at?: string
          valido_ate?: string | null
          valor_mensal?: number | null
          zona_numero?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ponto_anuncios_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "cliente_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ponto_anuncios_campanha_id_fkey"
            columns: ["campanha_id"]
            isOneToOne: false
            referencedRelation: "campanhas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ponto_anuncios_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ponto_anuncios_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "ponto_anuncios_cobranca_id_fkey"
            columns: ["cobranca_id"]
            isOneToOne: false
            referencedRelation: "contas_receber"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ponto_anuncios_cobranca_id_fkey"
            columns: ["cobranca_id"]
            isOneToOne: false
            referencedRelation: "dw_fact_receita"
            referencedColumns: ["conta_receber_id"]
          },
          {
            foreignKeyName: "ponto_anuncios_cobranca_id_fkey"
            columns: ["cobranca_id"]
            isOneToOne: false
            referencedRelation: "vw_cobranca_completa"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ponto_anuncios_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ponto_anuncios_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ponto_anuncios_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "media"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ponto_anuncios_ponto_id_fkey"
            columns: ["ponto_id"]
            isOneToOne: false
            referencedRelation: "pontos"
            referencedColumns: ["id"]
          },
        ]
      }
      ponto_precos: {
        Row: {
          ativo: boolean
          created_at: string
          created_by: string | null
          empresa_operadora_id: string
          id: string
          periodicidade: string
          ponto_id: string
          preco: number
          updated_at: string
          vigencia_fim: string | null
          vigencia_inicio: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          empresa_operadora_id: string
          id?: string
          periodicidade: string
          ponto_id: string
          preco: number
          updated_at?: string
          vigencia_fim?: string | null
          vigencia_inicio?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          empresa_operadora_id?: string
          id?: string
          periodicidade?: string
          ponto_id?: string
          preco?: number
          updated_at?: string
          vigencia_fim?: string | null
          vigencia_inicio?: string
        }
        Relationships: [
          {
            foreignKeyName: "ponto_precos_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ponto_precos_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ponto_precos_ponto_id_fkey"
            columns: ["ponto_id"]
            isOneToOne: false
            referencedRelation: "pontos"
            referencedColumns: ["id"]
          },
        ]
      }
      pontos: {
        Row: {
          ativo: boolean
          bairro: string | null
          categoria: string | null
          cep: string | null
          cidade: string | null
          codigo_publico: string | null
          complemento: string | null
          created_at: string
          created_by: string | null
          dados_cadastro: Json | null
          deleted_at: string | null
          descricao: string | null
          disponibilidade: string
          empresa_operadora_id: string
          estado: string | null
          foto_url: string | null
          galeria: NonNullable<Json>
          horario_funcionamento: string | null
          id: string
          latitude: number | null
          logradouro: string | null
          longitude: number | null
          modelo_comercial: string
          nome: string
          numero: string | null
          onde_ficam_as_telas: Json | null
          percentual_comissao: number | null
          periodicidade: string
          publico_estimado_dia: number | null
          quantidade_telas: number
          regras_comerciais: string | null
          status_operacional: string
          unidade_id: string | null
          updated_at: string
          valor_anuncio: number | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          bairro?: string | null
          categoria?: string | null
          cep?: string | null
          cidade?: string | null
          codigo_publico?: string | null
          complemento?: string | null
          created_at?: string
          created_by?: string | null
          dados_cadastro?: Json | null
          deleted_at?: string | null
          descricao?: string | null
          disponibilidade?: string
          empresa_operadora_id: string
          estado?: string | null
          foto_url?: string | null
          galeria?: NonNullable<Json>
          horario_funcionamento?: string | null
          id?: string
          latitude?: number | null
          logradouro?: string | null
          longitude?: number | null
          modelo_comercial?: string
          nome: string
          numero?: string | null
          onde_ficam_as_telas?: Json | null
          percentual_comissao?: number | null
          periodicidade?: string
          publico_estimado_dia?: number | null
          quantidade_telas?: number
          regras_comerciais?: string | null
          status_operacional?: string
          unidade_id?: string | null
          updated_at?: string
          valor_anuncio?: number | null
        }
        Update: {
          ativo?: boolean
          bairro?: string | null
          categoria?: string | null
          cep?: string | null
          cidade?: string | null
          codigo_publico?: string | null
          complemento?: string | null
          created_at?: string
          created_by?: string | null
          dados_cadastro?: Json | null
          deleted_at?: string | null
          descricao?: string | null
          disponibilidade?: string
          empresa_operadora_id?: string
          estado?: string | null
          foto_url?: string | null
          galeria?: NonNullable<Json>
          horario_funcionamento?: string | null
          id?: string
          latitude?: number | null
          logradouro?: string | null
          longitude?: number | null
          modelo_comercial?: string
          nome?: string
          numero?: string | null
          onde_ficam_as_telas?: Json | null
          percentual_comissao?: number | null
          periodicidade?: string
          publico_estimado_dia?: number | null
          quantidade_telas?: number
          regras_comerciais?: string | null
          status_operacional?: string
          unidade_id?: string | null
          updated_at?: string
          valor_anuncio?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "pontos_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pontos_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pontos_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: true
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      portal_aprovacoes: {
        Row: {
          comentarios: string | null
          created_at: string
          data_decisao: string | null
          decidido_por: string | null
          empresa_operadora_id: string
          id: string
          producao_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          comentarios?: string | null
          created_at?: string
          data_decisao?: string | null
          decidido_por?: string | null
          empresa_operadora_id: string
          id?: string
          producao_id: string
          status?: string
        }
        Update: {
          comentarios?: string | null
          created_at?: string
          data_decisao?: string | null
          decidido_por?: string | null
          empresa_operadora_id?: string
          id?: string
          producao_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "portal_aprovacoes_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_aprovacoes_producao_id_fkey"
            columns: ["producao_id"]
            isOneToOne: false
            referencedRelation: "producoes"
            referencedColumns: ["id"]
          },
        ]
      }
      portal_chamados: {
        Row: {
          assunto: string
          contrato_id: string
          created_at: string
          created_by: string | null
          descricao: string
          empresa_operadora_id: string
          id: string
          prioridade: string
          status: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          assunto: string
          contrato_id: string
          created_at?: string
          created_by?: string | null
          descricao: string
          empresa_operadora_id: string
          id?: string
          prioridade?: string
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          assunto?: string
          contrato_id?: string
          created_at?: string
          created_by?: string | null
          descricao?: string
          empresa_operadora_id?: string
          id?: string
          prioridade?: string
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "portal_chamados_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_chamados_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_contrato"
            referencedColumns: ["contrato_id"]
          },
          {
            foreignKeyName: "portal_chamados_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      portal_primeiro_acesso: {
        Row: {
          primeiro_acesso_em: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          primeiro_acesso_em?: string
          usuario_id: string
        }
        Update: {
          primeiro_acesso_em?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "portal_primeiro_acesso_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: true
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      preco_auditoria: {
        Row: {
          created_at: string
          id: string
          justificativa: string
          preco_promocional_anterior: number | null
          preco_promocional_novo: number | null
          produto_id: string
          responsavel_id: string | null
          responsavel_nome: string | null
          tipo_alteracao: string
          valor_anterior: number
          valor_novo: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          justificativa: string
          preco_promocional_anterior?: number | null
          preco_promocional_novo?: number | null
          produto_id: string
          responsavel_id?: string | null
          responsavel_nome?: string | null
          tipo_alteracao: string
          valor_anterior: number
          valor_novo: number
        }
        Update: {
          created_at?: string
          id?: string
          justificativa?: string
          preco_promocional_anterior?: number | null
          preco_promocional_novo?: number | null
          produto_id?: string
          responsavel_id?: string | null
          responsavel_nome?: string | null
          tipo_alteracao?: string
          valor_anterior?: number
          valor_novo?: number
        }
        Relationships: [
          {
            foreignKeyName: "preco_auditoria_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "preco_auditoria_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      producao_auditoria: {
        Row: {
          created_at: string
          created_by: string | null
          empresa_operadora_id: string
          id: string
          observacoes: string | null
          producao_id: string
          status_anterior: string | null
          status_novo: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          empresa_operadora_id: string
          id?: string
          observacoes?: string | null
          producao_id: string
          status_anterior?: string | null
          status_novo?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          empresa_operadora_id?: string
          id?: string
          observacoes?: string | null
          producao_id?: string
          status_anterior?: string | null
          status_novo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "producao_auditoria_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_auditoria_producao_id_fkey"
            columns: ["producao_id"]
            isOneToOne: false
            referencedRelation: "producoes"
            referencedColumns: ["id"]
          },
        ]
      }
      producao_historico: {
        Row: {
          created_at: string
          descricao: string
          id: string
          producao_id: string
          status_anterior: string | null
          status_novo: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          descricao: string
          id?: string
          producao_id: string
          status_anterior?: string | null
          status_novo: string
          usuario_id?: string | null
        }
        Update: {
          created_at?: string
          descricao?: string
          id?: string
          producao_id?: string
          status_anterior?: string | null
          status_novo?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "producao_historico_producao_id_fkey"
            columns: ["producao_id"]
            isOneToOne: false
            referencedRelation: "ordens_producao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_historico_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      producao_midia: {
        Row: {
          altura_px: number | null
          aprovado_em: string | null
          aprovado_por: string | null
          checksum: string | null
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          duracao_segundos: number | null
          empresa_operadora_id: string | null
          id: string
          largura_px: number | null
          media_id: string | null
          mime_type: string | null
          motivo_rejeicao: string | null
          object_key: string | null
          observacoes: string | null
          pedido_insercao_id: string | null
          producao_id: string
          status_aprovacao: string
          tamanho_bytes: number | null
          tipo_midia: string
          titulo: string
          updated_at: string
          updated_by: string | null
          versao: number
        }
        ComputedFields: never
        Insert: {
          altura_px?: number | null
          aprovado_em?: string | null
          aprovado_por?: string | null
          checksum?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          duracao_segundos?: number | null
          empresa_operadora_id?: string | null
          id?: string
          largura_px?: number | null
          media_id?: string | null
          mime_type?: string | null
          motivo_rejeicao?: string | null
          object_key?: string | null
          observacoes?: string | null
          pedido_insercao_id?: string | null
          producao_id: string
          status_aprovacao?: string
          tamanho_bytes?: number | null
          tipo_midia?: string
          titulo?: string
          updated_at?: string
          updated_by?: string | null
          versao?: number
        }
        Update: {
          altura_px?: number | null
          aprovado_em?: string | null
          aprovado_por?: string | null
          checksum?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          duracao_segundos?: number | null
          empresa_operadora_id?: string | null
          id?: string
          largura_px?: number | null
          media_id?: string | null
          mime_type?: string | null
          motivo_rejeicao?: string | null
          object_key?: string | null
          observacoes?: string | null
          pedido_insercao_id?: string | null
          producao_id?: string
          status_aprovacao?: string
          tamanho_bytes?: number | null
          tipo_midia?: string
          titulo?: string
          updated_at?: string
          updated_by?: string | null
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "producao_midia_aprovado_por_fkey"
            columns: ["aprovado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_midia_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_midia_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_midia_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "medias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_midia_pedido_insercao_id_fkey"
            columns: ["pedido_insercao_id"]
            isOneToOne: false
            referencedRelation: "pedidos_insercao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_midia_producao_id_fkey"
            columns: ["producao_id"]
            isOneToOne: false
            referencedRelation: "ordens_producao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_midia_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      producao_versoes: {
        Row: {
          checksum: string | null
          created_at: string
          created_by: string | null
          file_url: string | null
          id: string
          mime_type: string
          object_key: string
          observacoes_versao: string | null
          producao_midia_id: string
          status_versao: string
          tamanho_bytes: number
          versao: number
        }
        ComputedFields: never
        Insert: {
          checksum?: string | null
          created_at?: string
          created_by?: string | null
          file_url?: string | null
          id?: string
          mime_type: string
          object_key: string
          observacoes_versao?: string | null
          producao_midia_id: string
          status_versao?: string
          tamanho_bytes?: number
          versao: number
        }
        Update: {
          checksum?: string | null
          created_at?: string
          created_by?: string | null
          file_url?: string | null
          id?: string
          mime_type?: string
          object_key?: string
          observacoes_versao?: string | null
          producao_midia_id?: string
          status_versao?: string
          tamanho_bytes?: number
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "producao_versoes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_versoes_producao_midia_id_fkey"
            columns: ["producao_midia_id"]
            isOneToOne: false
            referencedRelation: "producao_midia"
            referencedColumns: ["id"]
          },
        ]
      }
      producoes: {
        Row: {
          created_at: string
          created_by: string | null
          descricao: string | null
          empresa_operadora_id: string
          id: string
          pedido_insercao_id: string
          prazo: string | null
          prioridade: string
          status: string
          titulo: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          empresa_operadora_id: string
          id?: string
          pedido_insercao_id: string
          prazo?: string | null
          prioridade?: string
          status?: string
          titulo: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          empresa_operadora_id?: string
          id?: string
          pedido_insercao_id?: string
          prazo?: string | null
          prioridade?: string
          status?: string
          titulo?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "producoes_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producoes_pedido_insercao_id_fkey"
            columns: ["pedido_insercao_id"]
            isOneToOne: false
            referencedRelation: "pedidos_insercao"
            referencedColumns: ["id"]
          },
        ]
      }
      produto_precos: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          justificativa: string
          preco: number
          preco_promocional: number | null
          produto_id: string
          promocao_fim: string | null
          promocao_inicio: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          justificativa: string
          preco: number
          preco_promocional?: number | null
          produto_id: string
          promocao_fim?: string | null
          promocao_inicio?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          justificativa?: string
          preco?: number
          preco_promocional?: number | null
          produto_id?: string
          promocao_fim?: string | null
          promocao_inicio?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "produto_precos_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_precos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      produtos: {
        Row: {
          ativo: boolean
          categoria: string | null
          cliente_id: string
          codigo: string | null
          created_at: string
          created_by: string | null
          descricao: string | null
          empresa_operadora_id: string
          id: string
          imagem_url: string | null
          marca: string | null
          nome: string
          preco_atual: number
          preco_promocional: number | null
          promocao_fim: string | null
          promocao_inicio: string | null
          unidade_medida: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          categoria?: string | null
          cliente_id: string
          codigo?: string | null
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          empresa_operadora_id: string
          id?: string
          imagem_url?: string | null
          marca?: string | null
          nome: string
          preco_atual?: number
          preco_promocional?: number | null
          promocao_fim?: string | null
          promocao_inicio?: string | null
          unidade_medida?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          ativo?: boolean
          categoria?: string | null
          cliente_id?: string
          codigo?: string | null
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          empresa_operadora_id?: string
          id?: string
          imagem_url?: string | null
          marca?: string | null
          nome?: string
          preco_atual?: number
          preco_promocional?: number | null
          promocao_fim?: string | null
          promocao_inicio?: string | null
          unidade_medida?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "produtos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "produtos_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          alerta_whatsapp: string | null
          company_name: string
          created_at: string
          email: string
          full_name: string
          id: string
          offline_notification_enabled: boolean
          offline_notification_threshold: number
          status: Database["public"]["Enums"]["approval_status"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          company_name: string
          created_at?: string
          email: string
          full_name: string
          id?: string
          alerta_whatsapp?: string | null
          offline_notification_enabled?: boolean
          offline_notification_threshold?: number
          status?: Database["public"]["Enums"]["approval_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          company_name?: string
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          alerta_whatsapp?: string | null
          offline_notification_enabled?: boolean
          offline_notification_threshold?: number
          status?: Database["public"]["Enums"]["approval_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      proof_of_play: {
        Row: {
          captured_at: string | null
          device_id: string | null
          id: string
          media_id: string | null
          screenshot_url: string | null
        }
        ComputedFields: never
        Insert: {
          captured_at?: string | null
          device_id?: string | null
          id?: string
          media_id?: string | null
          screenshot_url?: string | null
        }
        Update: {
          captured_at?: string | null
          device_id?: string | null
          id?: string
          media_id?: string | null
          screenshot_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "proof_of_play_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "devices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proof_of_play_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "medias"
            referencedColumns: ["id"]
          },
        ]
      }
      proposta_versoes: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          numero_versao: number
          pdf_url: string | null
          proposta_id: string
          snapshot_dados: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          numero_versao: number
          pdf_url?: string | null
          proposta_id: string
          snapshot_dados: NonNullable<Json>
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          numero_versao?: number
          pdf_url?: string | null
          proposta_id?: string
          snapshot_dados?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "proposta_versoes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proposta_versoes_proposta_id_fkey"
            columns: ["proposta_id"]
            isOneToOne: false
            referencedRelation: "propostas"
            referencedColumns: ["id"]
          },
        ]
      }
      propostas: {
        Row: {
          cliente_id: string
          created_at: string
          created_by: string | null
          data_fim: string | null
          data_inicio: string | null
          delete_reason: string | null
          deleted_at: string | null
          deleted_by: string | null
          desconto: number | null
          duracao_segundos: number | null
          empresa_operadora_id: string
          forma_pagamento: string
          id: string
          numero_proposta: string
          observacoes: string | null
          pdf_url: string | null
          representante_id: string | null
          status: string
          titulo_campanha: string | null
          updated_at: string
          updated_by: string | null
          validade_dias: number
          valor_final: number
          valor_total: number
          versao_atual: number
          version: number
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          created_at?: string
          created_by?: string | null
          data_fim?: string | null
          data_inicio?: string | null
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          desconto?: number | null
          duracao_segundos?: number | null
          empresa_operadora_id: string
          forma_pagamento: string
          id?: string
          numero_proposta: string
          observacoes?: string | null
          pdf_url?: string | null
          representante_id?: string | null
          status?: string
          titulo_campanha?: string | null
          updated_at?: string
          updated_by?: string | null
          validade_dias?: number
          valor_final: number
          valor_total: number
          versao_atual?: number
          version?: number
        }
        Update: {
          cliente_id?: string
          created_at?: string
          created_by?: string | null
          data_fim?: string | null
          data_inicio?: string | null
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          desconto?: number | null
          duracao_segundos?: number | null
          empresa_operadora_id?: string
          forma_pagamento?: string
          id?: string
          numero_proposta?: string
          observacoes?: string | null
          pdf_url?: string | null
          representante_id?: string | null
          status?: string
          titulo_campanha?: string | null
          updated_at?: string
          updated_by?: string | null
          validade_dias?: number
          valor_final?: number
          valor_total?: number
          versao_atual?: number
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "propostas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "propostas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "propostas_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "propostas_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "propostas_representante_id_fkey"
            columns: ["representante_id"]
            isOneToOne: false
            referencedRelation: "representantes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "propostas_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      radio_playlist_itens: {
        Row: {
          created_at: string
          id: string
          media_id: string
          playlist_id: string
          posicao: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          media_id: string
          playlist_id: string
          posicao?: number
        }
        Update: {
          created_at?: string
          id?: string
          media_id?: string
          playlist_id?: string
          posicao?: number
        }
        Relationships: [
          {
            foreignKeyName: "radio_playlist_itens_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "media"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "radio_playlist_itens_playlist_id_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "radio_playlists"
            referencedColumns: ["id"]
          },
        ]
      }
      radio_playlists: {
        Row: {
          created_at: string
          embaralhar: boolean
          empresa_operadora_id: string | null
          id: string
          nome: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          embaralhar?: boolean
          empresa_operadora_id?: string | null
          id?: string
          nome: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          embaralhar?: boolean
          empresa_operadora_id?: string | null
          id?: string
          nome?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "radio_playlists_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      recebimentos_conciliacao: {
        Row: {
          autenticacao: string | null
          created_at: string
          data_conciliacao: string
          gateway: string
          id: string
          nsu: string | null
          pagamento_id: string
          txid: string | null
        }
        ComputedFields: never
        Insert: {
          autenticacao?: string | null
          created_at?: string
          data_conciliacao?: string
          gateway?: string
          id?: string
          nsu?: string | null
          pagamento_id: string
          txid?: string | null
        }
        Update: {
          autenticacao?: string | null
          created_at?: string
          data_conciliacao?: string
          gateway?: string
          id?: string
          nsu?: string | null
          pagamento_id?: string
          txid?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "recebimentos_conciliacao_pagamento_id_fkey"
            columns: ["pagamento_id"]
            isOneToOne: false
            referencedRelation: "pagamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      redes: {
        Row: {
          ativo: boolean
          created_at: string
          descricao: string | null
          empresa_operadora_id: string
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          empresa_operadora_id: string
          id?: string
          nome: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          empresa_operadora_id?: string
          id?: string
          nome?: string
        }
        Relationships: [
          {
            foreignKeyName: "redes_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      regras_cobranca: {
        Row: {
          ativo: boolean
          atualizado_em: string
          canais_habilitados: string[]
          criado_em: string
          criado_por: string | null
          empresa_operadora_id: string
          evento_situacao: string
          id: string
          nome: string
          prioridade: string
          trigger_dias: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          canais_habilitados?: string[]
          criado_em?: string
          criado_por?: string | null
          empresa_operadora_id: string
          evento_situacao?: string
          id?: string
          nome: string
          prioridade?: string
          trigger_dias: number
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          canais_habilitados?: string[]
          criado_em?: string
          criado_por?: string | null
          empresa_operadora_id?: string
          evento_situacao?: string
          id?: string
          nome?: string
          prioridade?: string
          trigger_dias?: number
        }
        Relationships: [
          {
            foreignKeyName: "regras_cobranca_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "regras_cobranca_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      remote_commands: {
        Row: {
          command: string
          created_at: string
          executed_at: string | null
          id: string
          payload: Json | null
          screen_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          command: string
          created_at?: string
          executed_at?: string | null
          id?: string
          payload?: Json | null
          screen_id: string
          status?: string
        }
        Update: {
          command?: string
          created_at?: string
          executed_at?: string | null
          id?: string
          payload?: Json | null
          screen_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "remote_commands_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_tela"
            referencedColumns: ["tela_id"]
          },
          {
            foreignKeyName: "remote_commands_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "screens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "remote_commands_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "vw_offline_screens"
            referencedColumns: ["id"]
          },
        ]
      }
      repasses_parceiros: {
        Row: {
          anuncios_distintos_count: number
          competencia_mes_ano: string
          conta_receber_id: string
          contrato_estabelecimento_id: string | null
          contrato_parceiro_id: string | null
          created_at: string
          data_liquidacao_recebimento: string
          data_pagamento_parceiro: string | null
          empresa_operadora_id: string
          id: string
          idempotency_key: string
          modelo_comercial_snapshot: string
          pagamento_id: string | null
          percentual_snapshot: number
          ponto_id: string
          status: string
          unidade_id: string | null
          updated_at: string
          valor_base_anuncio_snapshot: number
          valor_repasse: number
        }
        ComputedFields: never
        Insert: {
          anuncios_distintos_count?: number
          competencia_mes_ano: string
          conta_receber_id: string
          contrato_estabelecimento_id?: string | null
          contrato_parceiro_id?: string | null
          created_at?: string
          data_liquidacao_recebimento?: string
          data_pagamento_parceiro?: string | null
          empresa_operadora_id: string
          id?: string
          idempotency_key: string
          modelo_comercial_snapshot: string
          pagamento_id?: string | null
          percentual_snapshot?: number
          ponto_id: string
          status?: string
          unidade_id?: string | null
          updated_at?: string
          valor_base_anuncio_snapshot: number
          valor_repasse: number
        }
        Update: {
          anuncios_distintos_count?: number
          competencia_mes_ano?: string
          conta_receber_id?: string
          contrato_estabelecimento_id?: string | null
          contrato_parceiro_id?: string | null
          created_at?: string
          data_liquidacao_recebimento?: string
          data_pagamento_parceiro?: string | null
          empresa_operadora_id?: string
          id?: string
          idempotency_key?: string
          modelo_comercial_snapshot?: string
          pagamento_id?: string | null
          percentual_snapshot?: number
          ponto_id?: string
          status?: string
          unidade_id?: string | null
          updated_at?: string
          valor_base_anuncio_snapshot?: number
          valor_repasse?: number
        }
        Relationships: [
          {
            foreignKeyName: "repasses_parceiros_conta_receber_id_fkey"
            columns: ["conta_receber_id"]
            isOneToOne: false
            referencedRelation: "contas_receber"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repasses_parceiros_conta_receber_id_fkey"
            columns: ["conta_receber_id"]
            isOneToOne: false
            referencedRelation: "dw_fact_receita"
            referencedColumns: ["conta_receber_id"]
          },
          {
            foreignKeyName: "repasses_parceiros_conta_receber_id_fkey"
            columns: ["conta_receber_id"]
            isOneToOne: false
            referencedRelation: "vw_cobranca_completa"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repasses_parceiros_contrato_estabelecimento_id_fkey"
            columns: ["contrato_estabelecimento_id"]
            isOneToOne: false
            referencedRelation: "contrato_estabelecimentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repasses_parceiros_contrato_parceiro_id_fkey"
            columns: ["contrato_parceiro_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repasses_parceiros_contrato_parceiro_id_fkey"
            columns: ["contrato_parceiro_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_contrato"
            referencedColumns: ["contrato_id"]
          },
          {
            foreignKeyName: "repasses_parceiros_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repasses_parceiros_pagamento_id_fkey"
            columns: ["pagamento_id"]
            isOneToOne: false
            referencedRelation: "pagamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repasses_parceiros_ponto_id_fkey"
            columns: ["ponto_id"]
            isOneToOne: false
            referencedRelation: "pontos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repasses_parceiros_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      representantes: {
        Row: {
          ativo: boolean
          banco_agencia: string | null
          banco_conta: string | null
          banco_nome: string | null
          chave_pix: string | null
          codigo_publico: string | null
          codigo_representante: number | null
          comissao_porcentagem: number | null
          cpf_cnpj: string
          created_at: string
          created_by: string | null
          delete_reason: string | null
          deleted_at: string | null
          deleted_by: string | null
          empresa_operadora_id: string
          id: string
          razao_social: string | null
          updated_at: string
          updated_by: string | null
          usuario_id: string
          version: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          banco_agencia?: string | null
          banco_conta?: string | null
          banco_nome?: string | null
          chave_pix?: string | null
          codigo_publico?: string | null
          codigo_representante?: number | null
          comissao_porcentagem?: number | null
          cpf_cnpj: string
          created_at?: string
          created_by?: string | null
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          empresa_operadora_id: string
          id?: string
          razao_social?: string | null
          updated_at?: string
          updated_by?: string | null
          usuario_id: string
          version?: number
        }
        Update: {
          ativo?: boolean
          banco_agencia?: string | null
          banco_conta?: string | null
          banco_nome?: string | null
          chave_pix?: string | null
          codigo_publico?: string | null
          codigo_representante?: number | null
          comissao_porcentagem?: number | null
          cpf_cnpj?: string
          created_at?: string
          created_by?: string | null
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          empresa_operadora_id?: string
          id?: string
          razao_social?: string | null
          updated_at?: string
          updated_by?: string | null
          usuario_id?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "representantes_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "representantes_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: true
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      revisoes: {
        Row: {
          campanha_id: string
          concluido: boolean
          created_at: string
          descricao_ajuste: string
          id: string
          solicitado_por_nome: string
        }
        ComputedFields: never
        Insert: {
          campanha_id: string
          concluido?: boolean
          created_at?: string
          descricao_ajuste: string
          id?: string
          solicitado_por_nome: string
        }
        Update: {
          campanha_id?: string
          concluido?: boolean
          created_at?: string
          descricao_ajuste?: string
          id?: string
          solicitado_por_nome?: string
        }
        Relationships: [
          {
            foreignKeyName: "revisoes_campanha_id_fkey"
            columns: ["campanha_id"]
            isOneToOne: false
            referencedRelation: "campanhas"
            referencedColumns: ["id"]
          },
        ]
      }
      role_permissions: {
        Row: {
          created_at: string | null
          permission_id: string
          role_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          permission_id: string
          role_id: string
        }
        Update: {
          created_at?: string | null
          permission_id?: string
          role_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "role_permissions_permission_id_fkey"
            columns: ["permission_id"]
            isOneToOne: false
            referencedRelation: "permissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "role_permissions_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
      roles: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          name: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      roles_permissoes: {
        Row: {
          created_at: string
          id: string
          perfil_id: string
          permissao: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          perfil_id: string
          permissao: string
        }
        Update: {
          created_at?: string
          id?: string
          perfil_id?: string
          permissao?: string
        }
        Relationships: [
          {
            foreignKeyName: "roles_permissoes_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
        ]
      }
      screen_layouts: {
        Row: {
          altura_px: number
          ativo: boolean
          cor_fundo: string
          created_at: string
          created_by: string | null
          empresa_operadora_id: string | null
          id: string
          largura_px: number
          screen_id: string
          updated_at: string
          updated_by: string | null
          versao: number
        }
        ComputedFields: never
        Insert: {
          altura_px: number
          ativo?: boolean
          cor_fundo?: string
          created_at?: string
          created_by?: string | null
          empresa_operadora_id?: string | null
          id?: string
          largura_px: number
          screen_id: string
          updated_at?: string
          updated_by?: string | null
          versao?: number
        }
        Update: {
          altura_px?: number
          ativo?: boolean
          cor_fundo?: string
          created_at?: string
          created_by?: string | null
          empresa_operadora_id?: string | null
          id?: string
          largura_px?: number
          screen_id?: string
          updated_at?: string
          updated_by?: string | null
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "screen_layouts_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "screen_layouts_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: true
            referencedRelation: "dw_dim_tela"
            referencedColumns: ["tela_id"]
          },
          {
            foreignKeyName: "screen_layouts_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: true
            referencedRelation: "screens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "screen_layouts_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: true
            referencedRelation: "vw_offline_screens"
            referencedColumns: ["id"]
          },
        ]
      }
      screen_schedules: {
        Row: {
          created_at: string
          days_of_week: number[]
          end_time: string
          id: string
          is_active: boolean
          name: string
          playlist_id: string
          priority: number
          screen_id: string
          start_time: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          days_of_week?: number[]
          end_time: string
          id?: string
          is_active?: boolean
          name: string
          playlist_id: string
          priority?: number
          screen_id: string
          start_time: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          days_of_week?: number[]
          end_time?: string
          id?: string
          is_active?: boolean
          name?: string
          playlist_id?: string
          priority?: number
          screen_id?: string
          start_time?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "screen_schedules_playlist_id_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "screen_schedules_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_tela"
            referencedColumns: ["tela_id"]
          },
          {
            foreignKeyName: "screen_schedules_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "screens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "screen_schedules_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "vw_offline_screens"
            referencedColumns: ["id"]
          },
        ]
      }
      screens: {
        Row: {
          app_version: string | null
          audio_enabled: boolean | null
          bloqueada_por_inadimplencia: boolean
          bloqueio_auto_liberado_em: string | null
          bound_device_id: string | null
          cadastrada_por: string | null
          cadastrada_por_papel: string | null
          capa_url: string | null
          cidade: string | null
          cliente_id: string | null
          cobranca_id: string | null
          codigo_operacional: string
          cpu_temp: string | null
          created_at: string
          criada_por_gestor: boolean
          custom_id: string | null
          description: string | null
          device_type: string | null
          empresa_operadora_id: string | null
          endereco_instalacao: string | null
          estado: string | null
          foto_local_url: string | null
          free_space: string | null
          giro_quadro: number
          hardware_version: string | null
          id: string
          ip_address: string | null
          is_active: boolean
          last_action: string | null
          last_action_at: string | null
          last_action_value: string | null
          last_ping_at: string | null
          last_screenshot_at: string | null
          last_screenshot_type: string | null
          last_screenshot_url: string | null
          local_instalacao: string | null
          location: string | null
          name: string
          orientation: string | null
          player_id: string | null
          playlist_id: string | null
          ponto_id: string | null
          radio_ativa: boolean
          radio_playlist_id: string | null
          radio_volume: number
          ram_usage: string | null
          resolution: string | null
          rotacao_tela: number
          saved_playlist_id: string | null
          status: string | null
          status_grade: string | null
          status_note: string | null
          tamanho_polegadas: number | null
          tipo_tela: string
          updated_at: string
          uptime: string | null
          user_id: string | null
          valor_anuncio: number | null
          version: string | null
        }
        ComputedFields: never
        Insert: {
          app_version?: string | null
          audio_enabled?: boolean | null
          bloqueada_por_inadimplencia?: boolean
          bloqueio_auto_liberado_em?: string | null
          bound_device_id?: string | null
          cadastrada_por?: string | null
          cadastrada_por_papel?: string | null
          capa_url?: string | null
          cidade?: string | null
          cliente_id?: string | null
          cobranca_id?: string | null
          codigo_operacional?: string
          cpu_temp?: string | null
          created_at?: string
          criada_por_gestor?: boolean
          custom_id?: string | null
          description?: string | null
          device_type?: string | null
          empresa_operadora_id?: string | null
          endereco_instalacao?: string | null
          estado?: string | null
          foto_local_url?: string | null
          free_space?: string | null
          giro_quadro?: number
          hardware_version?: string | null
          id?: string
          ip_address?: string | null
          is_active?: boolean
          last_action?: string | null
          last_action_at?: string | null
          last_action_value?: string | null
          last_ping_at?: string | null
          last_screenshot_at?: string | null
          last_screenshot_type?: string | null
          last_screenshot_url?: string | null
          local_instalacao?: string | null
          location?: string | null
          name: string
          orientation?: string | null
          player_id?: string | null
          playlist_id?: string | null
          ponto_id?: string | null
          radio_ativa?: boolean
          radio_playlist_id?: string | null
          radio_volume?: number
          ram_usage?: string | null
          resolution?: string | null
          rotacao_tela: number
          saved_playlist_id?: string | null
          status?: string | null
          status_grade?: string | null
          status_note?: string | null
          tamanho_polegadas?: number | null
          tipo_tela?: string
          updated_at?: string
          uptime?: string | null
          user_id?: string | null
          valor_anuncio?: number | null
          version?: string | null
        }
        Update: {
          app_version?: string | null
          audio_enabled?: boolean | null
          bloqueada_por_inadimplencia?: boolean
          bloqueio_auto_liberado_em?: string | null
          bound_device_id?: string | null
          cadastrada_por?: string | null
          cadastrada_por_papel?: string | null
          capa_url?: string | null
          cidade?: string | null
          cliente_id?: string | null
          cobranca_id?: string | null
          codigo_operacional?: string
          cpu_temp?: string | null
          created_at?: string
          criada_por_gestor?: boolean
          custom_id?: string | null
          description?: string | null
          device_type?: string | null
          empresa_operadora_id?: string | null
          endereco_instalacao?: string | null
          estado?: string | null
          foto_local_url?: string | null
          free_space?: string | null
          giro_quadro?: number
          hardware_version?: string | null
          id?: string
          ip_address?: string | null
          is_active?: boolean
          last_action?: string | null
          last_action_at?: string | null
          last_action_value?: string | null
          last_ping_at?: string | null
          last_screenshot_at?: string | null
          last_screenshot_type?: string | null
          last_screenshot_url?: string | null
          local_instalacao?: string | null
          location?: string | null
          name?: string
          orientation?: string | null
          player_id?: string | null
          playlist_id?: string | null
          ponto_id?: string | null
          radio_ativa?: boolean
          radio_playlist_id?: string | null
          radio_volume?: number
          ram_usage?: string | null
          resolution?: string | null
          rotacao_tela?: number
          saved_playlist_id?: string | null
          status?: string | null
          status_grade?: string | null
          status_note?: string | null
          tamanho_polegadas?: number | null
          tipo_tela?: string
          updated_at?: string
          uptime?: string | null
          user_id?: string | null
          valor_anuncio?: number | null
          version?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "screens_cadastrada_por_fkey"
            columns: ["cadastrada_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "screens_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "screens_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "screens_cobranca_id_fkey"
            columns: ["cobranca_id"]
            isOneToOne: false
            referencedRelation: "contas_receber"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "screens_cobranca_id_fkey"
            columns: ["cobranca_id"]
            isOneToOne: false
            referencedRelation: "dw_fact_receita"
            referencedColumns: ["conta_receber_id"]
          },
          {
            foreignKeyName: "screens_cobranca_id_fkey"
            columns: ["cobranca_id"]
            isOneToOne: false
            referencedRelation: "vw_cobranca_completa"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "screens_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "screens_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_player"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "screens_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "screens_playlist_id_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "screens_ponto_id_fkey"
            columns: ["ponto_id"]
            isOneToOne: false
            referencedRelation: "pontos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "screens_radio_playlist_id_fkey"
            columns: ["radio_playlist_id"]
            isOneToOne: false
            referencedRelation: "radio_playlists"
            referencedColumns: ["id"]
          },
        ]
      }
      screenshots_logs: {
        Row: {
          captured_at: string | null
          device_id: string | null
          id: string
          image_url: string | null
          media_id: string | null
        }
        ComputedFields: never
        Insert: {
          captured_at?: string | null
          device_id?: string | null
          id?: string
          image_url?: string | null
          media_id?: string | null
        }
        Update: {
          captured_at?: string | null
          device_id?: string | null
          id?: string
          image_url?: string | null
          media_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "screenshots_logs_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "devices"
            referencedColumns: ["id"]
          },
        ]
      }
      security_logs: {
        Row: {
          created_at: string
          details: Json | null
          event_type: string
          id: string
          ip_address: string | null
          user_agent: string | null
          user_email: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: Json | null
          event_type: string
          id?: string
          ip_address?: string | null
          user_agent?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          details?: Json | null
          event_type?: string
          id?: string
          ip_address?: string | null
          user_agent?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      sequencias_numeracao: {
        Row: {
          ano: number
          empresa_operadora_id: string
          id: string
          tipo_documento: string
          ultimo_valor: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ano: number
          empresa_operadora_id: string
          id?: string
          tipo_documento: string
          ultimo_valor?: number
          updated_at?: string
        }
        Update: {
          ano?: number
          empresa_operadora_id?: string
          id?: string
          tipo_documento?: string
          ultimo_valor?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sequencias_numeracao_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      solicitacoes: {
        Row: {
          created_at: string
          credencial_emitida_em: string | null
          decisao_data: string | null
          decisao_motivo: string | null
          descricao: string | null
          empresa_operadora_id: string
          entidade_id: string | null
          entidade_tipo: string | null
          id: string
          responsavel_id: string | null
          solicitante_id: string | null
          status: string
          tipo_solicitacao: string
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credencial_emitida_em?: string | null
          decisao_data?: string | null
          decisao_motivo?: string | null
          descricao?: string | null
          empresa_operadora_id: string
          entidade_id?: string | null
          entidade_tipo?: string | null
          id?: string
          responsavel_id?: string | null
          solicitante_id?: string | null
          status?: string
          tipo_solicitacao: string
          titulo: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          credencial_emitida_em?: string | null
          decisao_data?: string | null
          decisao_motivo?: string | null
          descricao?: string | null
          empresa_operadora_id?: string
          entidade_id?: string | null
          entidade_tipo?: string | null
          id?: string
          responsavel_id?: string | null
          solicitante_id?: string | null
          status?: string
          tipo_solicitacao?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "solicitacoes_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_solicitante_id_fkey"
            columns: ["solicitante_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      solicitacoes_acesso: {
        Row: {
          approval_token_expires_at: string | null
          approval_token_hash: string | null
          approval_used_at: string | null
          approved_at: string | null
          approved_by: string | null
          auth_user_id: string | null
          created_at: string
          criado_por: string | null
          dados_cadastro: Json | null
          email_admin_enviado: boolean
          email_admin_enviado_em: string | null
          email_usuario: string
          empresa_operadora_id: string | null
          id: string
          motivo_rejeicao: string | null
          nome_usuario: string
          notificacao_central_id: string | null
          origem: string
          perfil_solicitado_id: string | null
          rejected_at: string | null
          rejected_by: string | null
          status: string
          telefone: string | null
          tentativas_envio: number
          tipo_acesso: string
          updated_at: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          approval_token_expires_at?: string | null
          approval_token_hash?: string | null
          approval_used_at?: string | null
          approved_at?: string | null
          approved_by?: string | null
          auth_user_id?: string | null
          created_at?: string
          criado_por?: string | null
          dados_cadastro?: Json | null
          email_admin_enviado?: boolean
          email_admin_enviado_em?: string | null
          email_usuario: string
          empresa_operadora_id?: string | null
          id?: string
          motivo_rejeicao?: string | null
          nome_usuario: string
          notificacao_central_id?: string | null
          origem?: string
          perfil_solicitado_id?: string | null
          rejected_at?: string | null
          rejected_by?: string | null
          status?: string
          telefone?: string | null
          tentativas_envio?: number
          tipo_acesso: string
          updated_at?: string
          usuario_id?: string | null
        }
        Update: {
          approval_token_expires_at?: string | null
          approval_token_hash?: string | null
          approval_used_at?: string | null
          approved_at?: string | null
          approved_by?: string | null
          auth_user_id?: string | null
          created_at?: string
          criado_por?: string | null
          dados_cadastro?: Json | null
          email_admin_enviado?: boolean
          email_admin_enviado_em?: string | null
          email_usuario?: string
          empresa_operadora_id?: string | null
          id?: string
          motivo_rejeicao?: string | null
          nome_usuario?: string
          notificacao_central_id?: string | null
          origem?: string
          perfil_solicitado_id?: string | null
          rejected_at?: string | null
          rejected_by?: string | null
          status?: string
          telefone?: string | null
          tentativas_envio?: number
          tipo_acesso?: string
          updated_at?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "solicitacoes_acesso_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_acesso_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_acesso_perfil_solicitado_id_fkey"
            columns: ["perfil_solicitado_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_acesso_rejected_by_fkey"
            columns: ["rejected_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_acesso_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      storage_migration_map: {
        Row: {
          arquivo: string
          bucket: string
          created_at: string
          error_log: string | null
          id: string
          new_url: string
          old_url: string
          record_id: string
          status: string
          table_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          arquivo: string
          bucket: string
          created_at?: string
          error_log?: string | null
          id?: string
          new_url: string
          old_url: string
          record_id: string
          status?: string
          table_name: string
          updated_at?: string
        }
        Update: {
          arquivo?: string
          bucket?: string
          created_at?: string
          error_log?: string | null
          id?: string
          new_url?: string
          old_url?: string
          record_id?: string
          status?: string
          table_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      studio_acervo: {
        Row: {
          criado_em: string
          dados: Json | null
          empresa_operadora_id: string
          id: string
          nome: string | null
          promovido_para: string | null
          segmento: string | null
          tipo: string
          url: string | null
          usuario_id: string
          video: string | null
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          dados?: Json | null
          empresa_operadora_id: string
          id?: string
          nome?: string | null
          promovido_para?: string | null
          segmento?: string | null
          tipo: string
          url?: string | null
          usuario_id: string
          video?: string | null
        }
        Update: {
          criado_em?: string
          dados?: Json | null
          empresa_operadora_id?: string
          id?: string
          nome?: string | null
          promovido_para?: string | null
          segmento?: string | null
          tipo?: string
          url?: string | null
          usuario_id?: string
          video?: string | null
        }
        Relationships: []
      }
      studio_agentes: {
        Row: {
          ativo: boolean
          criado_em: string
          criado_por: string | null
          id: string
          instrucoes: string
          modelo: string
          nome: string
          slug: string
          versao: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          criado_em?: string
          criado_por?: string | null
          id?: string
          instrucoes: string
          modelo: string
          nome: string
          slug: string
          versao: number
        }
        Update: {
          ativo?: boolean
          criado_em?: string
          criado_por?: string | null
          id?: string
          instrucoes?: string
          modelo?: string
          nome?: string
          slug?: string
          versao?: number
        }
        Relationships: []
      }
      studio_ai_carteiras: {
        Row: {
          atualizado_em: string
          cliente_id: string | null
          empresa_operadora_id: string
          id: string
          reservado: number
          saldo: number
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          cliente_id?: string | null
          empresa_operadora_id: string
          id?: string
          reservado?: number
          saldo?: number
          usuario_id?: string | null
        }
        Update: {
          atualizado_em?: string
          cliente_id?: string | null
          empresa_operadora_id?: string
          id?: string
          reservado?: number
          saldo?: number
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "studio_ai_carteiras_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: true
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "studio_ai_carteiras_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: true
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "studio_ai_carteiras_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "studio_ai_carteiras_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      studio_ai_compras: {
        Row: {
          carteira_id: string
          cliente_id: string | null
          conta_receber_id: string
          creditado_em: string | null
          criado_em: string
          criado_por: string
          empresa_operadora_id: string
          id: string
          quantidade: number
          status: string
          usuario_id: string | null
          valor_centavos: number
        }
        ComputedFields: never
        Insert: {
          carteira_id: string
          cliente_id?: string | null
          conta_receber_id: string
          creditado_em?: string | null
          criado_em?: string
          criado_por: string
          empresa_operadora_id: string
          id?: string
          quantidade: number
          status?: string
          usuario_id?: string | null
          valor_centavos: number
        }
        Update: {
          carteira_id?: string
          cliente_id?: string | null
          conta_receber_id?: string
          creditado_em?: string | null
          criado_em?: string
          criado_por?: string
          empresa_operadora_id?: string
          id?: string
          quantidade?: number
          status?: string
          usuario_id?: string | null
          valor_centavos?: number
        }
        Relationships: [
          {
            foreignKeyName: "studio_ai_compras_carteira_id_fkey"
            columns: ["carteira_id"]
            isOneToOne: false
            referencedRelation: "studio_ai_carteiras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "studio_ai_compras_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "studio_ai_compras_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
        ]
      }
      studio_ai_config: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          empresa_operadora_id: string
          habilitado: boolean
          limite_usd_mes: number
          max_referencias: number
          modelo_padrao: string
          modelos_habilitados: string[]
          preco_credito_centavos: number
          qualidade_padrao: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          empresa_operadora_id: string
          habilitado?: boolean
          limite_usd_mes?: number
          max_referencias?: number
          modelo_padrao?: string
          modelos_habilitados?: string[]
          preco_credito_centavos?: number
          qualidade_padrao?: string
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          empresa_operadora_id?: string
          habilitado?: boolean
          limite_usd_mes?: number
          max_referencias?: number
          modelo_padrao?: string
          modelos_habilitados?: string[]
          preco_credito_centavos?: number
          qualidade_padrao?: string
        }
        Relationships: [
          {
            foreignKeyName: "studio_ai_config_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: true
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      studio_ai_conversas: {
        Row: {
          atualizado_em: string
          cliente_id: string | null
          criado_em: string
          empresa_operadora_id: string
          id: string
          operador_id: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          cliente_id?: string | null
          criado_em?: string
          empresa_operadora_id: string
          id?: string
          operador_id: string
          titulo?: string
        }
        Update: {
          atualizado_em?: string
          cliente_id?: string | null
          criado_em?: string
          empresa_operadora_id?: string
          id?: string
          operador_id?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "studio_ai_conversas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "studio_ai_conversas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "studio_ai_conversas_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      studio_ai_imagens: {
        Row: {
          alfa: string
          alfa_relatorio: Json | null
          altura: number
          bytes: number
          cliente_id: string | null
          conversa_id: string
          criado_em: string
          empresa_operadora_id: string
          id: string
          job_id: string
          largura: number
          mime: string
          modelo: string
          path: string
          sha256: string
          url: string
          versao_de: string | null
        }
        ComputedFields: never
        Insert: {
          alfa: string
          alfa_relatorio?: Json | null
          altura: number
          bytes: number
          cliente_id?: string | null
          conversa_id: string
          criado_em?: string
          empresa_operadora_id: string
          id?: string
          job_id: string
          largura: number
          mime: string
          modelo: string
          path: string
          sha256: string
          url: string
          versao_de?: string | null
        }
        Update: {
          alfa?: string
          alfa_relatorio?: Json | null
          altura?: number
          bytes?: number
          cliente_id?: string | null
          conversa_id?: string
          criado_em?: string
          empresa_operadora_id?: string
          id?: string
          job_id?: string
          largura?: number
          mime?: string
          modelo?: string
          path?: string
          sha256?: string
          url?: string
          versao_de?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "studio_ai_imagens_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "studio_ai_conversas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "studio_ai_imagens_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "studio_ai_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "studio_ai_imagens_versao_de_fkey"
            columns: ["versao_de"]
            isOneToOne: false
            referencedRelation: "studio_ai_imagens"
            referencedColumns: ["id"]
          },
        ]
      }
      studio_ai_jobs: {
        Row: {
          carteira_id: string | null
          cliente_id: string | null
          cobrar: boolean
          concluido_em: string | null
          conversa_id: string
          creditos: number
          criado_em: string
          custo_usd: number | null
          empresa_operadora_id: string
          erro: string | null
          id: string
          idempotencia: string
          iniciado_em: string | null
          modelo: string
          operador_id: string
          origem_imagem_id: string | null
          parametros: NonNullable<Json>
          prompt_enviado: string
          prompt_original: string
          referencias: NonNullable<Json>
          status: string
          tipo: string
          uso: Json | null
        }
        ComputedFields: never
        Insert: {
          carteira_id?: string | null
          cliente_id?: string | null
          cobrar: boolean
          concluido_em?: string | null
          conversa_id: string
          creditos?: number
          criado_em?: string
          custo_usd?: number | null
          empresa_operadora_id: string
          erro?: string | null
          id?: string
          idempotencia: string
          iniciado_em?: string | null
          modelo: string
          operador_id: string
          origem_imagem_id?: string | null
          parametros?: NonNullable<Json>
          prompt_enviado: string
          prompt_original: string
          referencias?: NonNullable<Json>
          status?: string
          tipo: string
          uso?: Json | null
        }
        Update: {
          carteira_id?: string | null
          cliente_id?: string | null
          cobrar?: boolean
          concluido_em?: string | null
          conversa_id?: string
          creditos?: number
          criado_em?: string
          custo_usd?: number | null
          empresa_operadora_id?: string
          erro?: string | null
          id?: string
          idempotencia?: string
          iniciado_em?: string | null
          modelo?: string
          operador_id?: string
          origem_imagem_id?: string | null
          parametros?: NonNullable<Json>
          prompt_enviado?: string
          prompt_original?: string
          referencias?: NonNullable<Json>
          status?: string
          tipo?: string
          uso?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "studio_ai_jobs_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "studio_ai_conversas"
            referencedColumns: ["id"]
          },
        ]
      }
      studio_ai_movimentos: {
        Row: {
          carteira_id: string
          compra_id: string | null
          criado_em: string
          id: string
          idempotencia: string
          job_id: string | null
          motivo: string | null
          operador_id: string | null
          quantidade: number
          reservado_apos: number
          saldo_apos: number
          tipo: string
        }
        ComputedFields: never
        Insert: {
          carteira_id: string
          compra_id?: string | null
          criado_em?: string
          id?: string
          idempotencia: string
          job_id?: string | null
          motivo?: string | null
          operador_id?: string | null
          quantidade: number
          reservado_apos: number
          saldo_apos: number
          tipo: string
        }
        Update: {
          carteira_id?: string
          compra_id?: string | null
          criado_em?: string
          id?: string
          idempotencia?: string
          job_id?: string | null
          motivo?: string | null
          operador_id?: string | null
          quantidade?: number
          reservado_apos?: number
          saldo_apos?: number
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "studio_ai_movimentos_carteira_id_fkey"
            columns: ["carteira_id"]
            isOneToOne: false
            referencedRelation: "studio_ai_carteiras"
            referencedColumns: ["id"]
          },
        ]
      }
      studio_audio_edicoes: {
        Row: {
          atualizado_em: string
          criado_em: string
          duracao: number
          faixas: number
          id: string
          nome: string
          projeto: NonNullable<Json>
          sons: NonNullable<Json>
          tipo: string
          usuario_id: string
          versao: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          criado_em?: string
          duracao?: number
          faixas?: number
          id?: string
          nome?: string
          projeto: NonNullable<Json>
          sons?: NonNullable<Json>
          tipo?: string
          usuario_id?: string
          versao?: number
        }
        Update: {
          atualizado_em?: string
          criado_em?: string
          duracao?: number
          faixas?: number
          id?: string
          nome?: string
          projeto?: NonNullable<Json>
          sons?: NonNullable<Json>
          tipo?: string
          usuario_id?: string
          versao?: number
        }
        Relationships: []
      }
      studio_conhecimento: {
        Row: {
          ativo: boolean
          autor: string | null
          chave: string
          cliente_id: string | null
          conteudo: NonNullable<Json>
          criado_em: string
          empresa_operadora_id: string | null
          escopo: string
          id: string
          impressao: string
          motivo: string
          producao_id: string | null
          tipo: string
          versao: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          autor?: string | null
          chave: string
          cliente_id?: string | null
          conteudo: NonNullable<Json>
          criado_em?: string
          empresa_operadora_id?: string | null
          escopo: string
          id?: string
          impressao: string
          motivo: string
          producao_id?: string | null
          tipo: string
          versao: number
        }
        Update: {
          ativo?: boolean
          autor?: string | null
          chave?: string
          cliente_id?: string | null
          conteudo?: NonNullable<Json>
          criado_em?: string
          empresa_operadora_id?: string | null
          escopo?: string
          id?: string
          impressao?: string
          motivo?: string
          producao_id?: string | null
          tipo?: string
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "studio_conhecimento_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "studio_conhecimento_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "studio_conhecimento_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      studio_etapas: {
        Row: {
          agente: string
          arquivos: Json | null
          chave: string
          criado_em: string
          custo_usd: number
          empresa_operadora_id: string
          entrada: Json | null
          erro: string | null
          estado: string
          id: string
          idempotencia: string | null
          modelo: string | null
          neurons: number
          plano_versao: number
          por_usuario: string | null
          producao_id: string
          provedor: string | null
          saida: Json | null
          tentativas: number
          versao_diretriz: string | null
        }
        ComputedFields: never
        Insert: {
          agente: string
          arquivos?: Json | null
          chave: string
          criado_em?: string
          custo_usd?: number
          empresa_operadora_id: string
          entrada?: Json | null
          erro?: string | null
          estado?: string
          id?: string
          idempotencia?: string | null
          modelo?: string | null
          neurons?: number
          plano_versao?: number
          por_usuario?: string | null
          producao_id: string
          provedor?: string | null
          saida?: Json | null
          tentativas?: number
          versao_diretriz?: string | null
        }
        Update: {
          agente?: string
          arquivos?: Json | null
          chave?: string
          criado_em?: string
          custo_usd?: number
          empresa_operadora_id?: string
          entrada?: Json | null
          erro?: string | null
          estado?: string
          id?: string
          idempotencia?: string | null
          modelo?: string | null
          neurons?: number
          plano_versao?: number
          por_usuario?: string | null
          producao_id?: string
          provedor?: string | null
          saida?: Json | null
          tentativas?: number
          versao_diretriz?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "studio_etapas_producao_id_fkey"
            columns: ["producao_id"]
            isOneToOne: false
            referencedRelation: "studio_producoes"
            referencedColumns: ["id"]
          },
        ]
      }
      studio_locucoes: {
        Row: {
          caracteres: number
          criado_em: string
          empresa_operadora_id: string
          id: string
          modelo: string
          url: string
          usuario_id: string
          voz: string
        }
        ComputedFields: never
        Insert: {
          caracteres: number
          criado_em?: string
          empresa_operadora_id: string
          id?: string
          modelo: string
          url: string
          usuario_id: string
          voz: string
        }
        Update: {
          caracteres?: number
          criado_em?: string
          empresa_operadora_id?: string
          id?: string
          modelo?: string
          url?: string
          usuario_id?: string
          voz?: string
        }
        Relationships: []
      }
      studio_modelos: {
        Row: {
          ativo: boolean
          atualizado_em: string
          criado_em: string
          criado_por: string
          dados: NonNullable<Json>
          empresa_operadora_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          criado_em?: string
          criado_por: string
          dados: NonNullable<Json>
          empresa_operadora_id: string
          id: string
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          criado_em?: string
          criado_por?: string
          dados?: NonNullable<Json>
          empresa_operadora_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "studio_modelos_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      studio_producoes: {
        Row: {
          aprovado_plano_em: string | null
          atualizado_em: string
          briefing: NonNullable<Json>
          cenas: NonNullable<Json>
          cenas_qtd: number
          chave_idempotencia: string
          cliente_id: string | null
          criado_em: string
          custo_neurons: number
          custo_usd: number
          duracao_s: number
          edicao_versao: number
          edicoes: NonNullable<Json>
          empresa_operadora_id: string
          entregue_em: string | null
          erro: string | null
          estado: string
          formato: string
          id: string
          instrucao_ajuste: string | null
          montagem: NonNullable<Json>
          ordem: number[] | null
          plano: Json | null
          plano_versao: number
          processando_ate: string | null
          produtos: NonNullable<Json>
          resultado: NonNullable<Json>
          resultado_asset_id: string | null
          resultado_media_id: string | null
          rotulo: string | null
          tipo: string
          titulo: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          aprovado_plano_em?: string | null
          atualizado_em?: string
          briefing: NonNullable<Json>
          cenas?: NonNullable<Json>
          cenas_qtd: number
          chave_idempotencia: string
          cliente_id?: string | null
          criado_em?: string
          custo_neurons?: number
          custo_usd?: number
          duracao_s: number
          edicao_versao?: number
          edicoes?: NonNullable<Json>
          empresa_operadora_id: string
          entregue_em?: string | null
          erro?: string | null
          estado?: string
          formato: string
          id?: string
          instrucao_ajuste?: string | null
          montagem?: NonNullable<Json>
          ordem?: number[] | null
          plano?: Json | null
          plano_versao?: number
          processando_ate?: string | null
          produtos: NonNullable<Json>
          resultado?: NonNullable<Json>
          resultado_asset_id?: string | null
          resultado_media_id?: string | null
          rotulo?: string | null
          tipo: string
          titulo: string
          user_id: string
        }
        Update: {
          aprovado_plano_em?: string | null
          atualizado_em?: string
          briefing?: NonNullable<Json>
          cenas?: NonNullable<Json>
          cenas_qtd?: number
          chave_idempotencia?: string
          cliente_id?: string | null
          criado_em?: string
          custo_neurons?: number
          custo_usd?: number
          duracao_s?: number
          edicao_versao?: number
          edicoes?: NonNullable<Json>
          empresa_operadora_id?: string
          entregue_em?: string | null
          erro?: string | null
          estado?: string
          formato?: string
          id?: string
          instrucao_ajuste?: string | null
          montagem?: NonNullable<Json>
          ordem?: number[] | null
          plano?: Json | null
          plano_versao?: number
          processando_ate?: string | null
          produtos?: NonNullable<Json>
          resultado?: NonNullable<Json>
          resultado_asset_id?: string | null
          resultado_media_id?: string | null
          rotulo?: string | null
          tipo?: string
          titulo?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "studio_producoes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "studio_producoes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "studio_producoes_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "studio_producoes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      studio_projetos: {
        Row: {
          atualizado_em: string
          cliente_id: string | null
          criado_em: string
          dados: NonNullable<Json>
          empresa_operadora_id: string
          formato: string
          id: string
          miniatura_url: string | null
          modelo_id: string
          nome: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          cliente_id?: string | null
          criado_em?: string
          dados: NonNullable<Json>
          empresa_operadora_id: string
          formato: string
          id?: string
          miniatura_url?: string | null
          modelo_id: string
          nome: string
          user_id: string
        }
        Update: {
          atualizado_em?: string
          cliente_id?: string | null
          criado_em?: string
          dados?: NonNullable<Json>
          empresa_operadora_id?: string
          formato?: string
          id?: string
          miniatura_url?: string | null
          modelo_id?: string
          nome?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "studio_projetos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "studio_projetos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "studio_projetos_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      suporte_chamados: {
        Row: {
          aberto_por: string
          assunto: string
          categoria: string
          cliente_id: string | null
          created_at: string
          empresa_operadora_id: string
          id: string
          perfil_origem: string
          resolvido_em: string | null
          resolvido_por: string | null
          status: string
          ultima_mensagem_em: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aberto_por: string
          assunto: string
          categoria: string
          cliente_id?: string | null
          created_at?: string
          empresa_operadora_id: string
          id?: string
          perfil_origem: string
          resolvido_em?: string | null
          resolvido_por?: string | null
          status?: string
          ultima_mensagem_em?: string
          updated_at?: string
        }
        Update: {
          aberto_por?: string
          assunto?: string
          categoria?: string
          cliente_id?: string | null
          created_at?: string
          empresa_operadora_id?: string
          id?: string
          perfil_origem?: string
          resolvido_em?: string | null
          resolvido_por?: string | null
          status?: string
          ultima_mensagem_em?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "suporte_chamados_aberto_por_fkey"
            columns: ["aberto_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suporte_chamados_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suporte_chamados_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "suporte_chamados_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suporte_chamados_resolvido_por_fkey"
            columns: ["resolvido_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      suporte_mensagens: {
        Row: {
          chamado_id: string
          created_at: string
          do_atendente: boolean
          id: string
          mensagem: string
          remetente_id: string
        }
        ComputedFields: never
        Insert: {
          chamado_id: string
          created_at?: string
          do_atendente?: boolean
          id?: string
          mensagem: string
          remetente_id: string
        }
        Update: {
          chamado_id?: string
          created_at?: string
          do_atendente?: boolean
          id?: string
          mensagem?: string
          remetente_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "suporte_mensagens_chamado_id_fkey"
            columns: ["chamado_id"]
            isOneToOne: false
            referencedRelation: "suporte_chamados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suporte_mensagens_remetente_id_fkey"
            columns: ["remetente_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      system_errors: {
        Row: {
          created_at: string | null
          error_type: string
          hardware_stats: Json | null
          id: number
          message: string | null
          screen_id: string
          stack_trace: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          error_type: string
          hardware_stats?: Json | null
          id?: number
          message?: string | null
          screen_id: string
          stack_trace?: string | null
        }
        Update: {
          created_at?: string | null
          error_type?: string
          hardware_stats?: Json | null
          id?: number
          message?: string | null
          screen_id?: string
          stack_trace?: string | null
        }
        Relationships: []
      }
      system_events: {
        Row: {
          action: string
          created_at: string
          empresa_operadora_id: string | null
          entity: string
          entity_id: string | null
          id: string
          ip_address: string | null
          metadata: Json | null
          module: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          empresa_operadora_id?: string | null
          entity: string
          entity_id?: string | null
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          module: string
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          empresa_operadora_id?: string | null
          entity?: string
          entity_id?: string | null
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          module?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "system_events_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "system_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      system_ownership: {
        Row: {
          created_at: string | null
          id: string
          locked: boolean | null
          organization_id: string
          owner_user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          locked?: boolean | null
          organization_id: string
          owner_user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          locked?: boolean | null
          organization_id?: string
          owner_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "system_ownership_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "system_ownership_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      tabloide_catalogo: {
        Row: {
          cliente_id: string | null
          codigo: string | null
          created_at: string
          credito: string | null
          empresa_operadora_id: string
          fonte: string
          id: string
          imagem_url: string
          licenca: string | null
          nome: string
          nome_norm: string
          origem: string
          origem_url: string | null
          recortada: boolean
          recorte_tentado: boolean
          segmento: string | null
          updated_at: string
          usos: number
        }
        ComputedFields: never
        Insert: {
          cliente_id?: string | null
          codigo?: string | null
          created_at?: string
          credito?: string | null
          empresa_operadora_id?: string
          fonte?: string
          id?: string
          imagem_url: string
          licenca?: string | null
          nome: string
          nome_norm: string
          origem?: string
          origem_url?: string | null
          recortada?: boolean
          recorte_tentado?: boolean
          segmento?: string | null
          updated_at?: string
          usos?: number
        }
        Update: {
          cliente_id?: string | null
          codigo?: string | null
          created_at?: string
          credito?: string | null
          empresa_operadora_id?: string
          fonte?: string
          id?: string
          imagem_url?: string
          licenca?: string | null
          nome?: string
          nome_norm?: string
          origem?: string
          origem_url?: string | null
          recortada?: boolean
          recorte_tentado?: boolean
          segmento?: string | null
          updated_at?: string
          usos?: number
        }
        Relationships: []
      }
      tabloide_ia_uso: {
        Row: {
          dia: string
          empresa_operadora_id: string
          total: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          dia?: string
          empresa_operadora_id: string
          total?: number
          user_id: string
        }
        Update: {
          dia?: string
          empresa_operadora_id?: string
          total?: number
          user_id?: string
        }
        Relationships: []
      }
      tabloide_pedidos_de_foto: {
        Row: {
          atualizado_em: string
          criado_em: string
          empresa_operadora_id: string
          id: number
          nome: string
          nome_norm: string
          observacao: string | null
          pedidos: number
          status: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          criado_em?: string
          empresa_operadora_id: string
          id?: never
          nome: string
          nome_norm: string
          observacao?: string | null
          pedidos?: number
          status?: string
        }
        Update: {
          atualizado_em?: string
          criado_em?: string
          empresa_operadora_id?: string
          id?: never
          nome?: string
          nome_norm?: string
          observacao?: string | null
          pedidos?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "tabloide_pedidos_de_foto_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      tabloide_perfil: {
        Row: {
          cep: string | null
          cliente_id: string | null
          created_at: string
          dados: NonNullable<Json>
          empresa_operadora_id: string
          segmentos: string[]
          slug: string | null
          updated_at: string
          user_id: string
          visivel: boolean
        }
        ComputedFields: never
        Insert: {
          cep?: string | null
          cliente_id?: string | null
          created_at?: string
          dados?: NonNullable<Json>
          empresa_operadora_id?: string
          segmentos?: string[]
          slug?: string | null
          updated_at?: string
          user_id?: string
          visivel?: boolean
        }
        Update: {
          cep?: string | null
          cliente_id?: string | null
          created_at?: string
          dados?: NonNullable<Json>
          empresa_operadora_id?: string
          segmentos?: string[]
          slug?: string | null
          updated_at?: string
          user_id?: string
          visivel?: boolean
        }
        Relationships: []
      }
      tabloide_selos: {
        Row: {
          altura: number
          categoria: string
          cliente_id: string | null
          created_at: string
          criado_por: string | null
          dono_id: string | null
          empresa_operadora_id: string
          estado: string
          id: string
          imagem_url: string
          largura: number
          licenca: string | null
          mime: string
          miniatura_url: string | null
          nome: string
          ordem: number
          origem: string
          slug: string
          tipo: string
          titulo: string
          transparente: boolean
          updated_at: string
          versao: number
        }
        ComputedFields: never
        Insert: {
          altura: number
          categoria: string
          cliente_id?: string | null
          created_at?: string
          criado_por?: string | null
          dono_id?: string | null
          empresa_operadora_id?: string
          estado?: string
          id?: string
          imagem_url: string
          largura: number
          licenca?: string | null
          mime?: string
          miniatura_url?: string | null
          nome: string
          ordem?: number
          origem: string
          slug: string
          tipo?: string
          titulo: string
          transparente?: boolean
          updated_at?: string
          versao?: number
        }
        Update: {
          altura?: number
          categoria?: string
          cliente_id?: string | null
          created_at?: string
          criado_por?: string | null
          dono_id?: string | null
          empresa_operadora_id?: string
          estado?: string
          id?: string
          imagem_url?: string
          largura?: number
          licenca?: string | null
          mime?: string
          miniatura_url?: string | null
          nome?: string
          ordem?: number
          origem?: string
          slug?: string
          tipo?: string
          titulo?: string
          transparente?: boolean
          updated_at?: string
          versao?: number
        }
        Relationships: []
      }
      tabloides: {
        Row: {
          cliente_id: string | null
          config: NonNullable<Json>
          created_at: string
          deleted_at: string | null
          empresa_operadora_id: string
          formato: string
          grade: string
          id: string
          imagens_publicadas: string[]
          nome: string
          produtos: NonNullable<Json>
          publicado: boolean
          publicado_em: string | null
          segmento: string
          tema: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cliente_id?: string | null
          config?: NonNullable<Json>
          created_at?: string
          deleted_at?: string | null
          empresa_operadora_id?: string
          formato?: string
          grade?: string
          id?: string
          imagens_publicadas?: string[]
          nome?: string
          produtos?: NonNullable<Json>
          publicado?: boolean
          publicado_em?: string | null
          segmento?: string
          tema?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          cliente_id?: string | null
          config?: NonNullable<Json>
          created_at?: string
          deleted_at?: string | null
          empresa_operadora_id?: string
          formato?: string
          grade?: string
          id?: string
          imagens_publicadas?: string[]
          nome?: string
          produtos?: NonNullable<Json>
          publicado?: boolean
          publicado_em?: string | null
          segmento?: string
          tema?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      tarefas_producao: {
        Row: {
          created_at: string
          descricao: string | null
          id: string
          ordem_producao_id: string
          status: string
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          descricao?: string | null
          id?: string
          ordem_producao_id: string
          status?: string
          titulo: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          descricao?: string | null
          id?: string
          ordem_producao_id?: string
          status?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tarefas_producao_ordem_producao_id_fkey"
            columns: ["ordem_producao_id"]
            isOneToOne: false
            referencedRelation: "ordens_producao"
            referencedColumns: ["id"]
          },
        ]
      }
      telas: {
        Row: {
          ativo: boolean
          created_at: string
          deleted_at: string | null
          empresa_operadora_id: string
          id: string
          local_id: string
          nome_tela: string
          orientacao: string
          resolucao: string
          screen_code: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          deleted_at?: string | null
          empresa_operadora_id: string
          id?: string
          local_id: string
          nome_tela: string
          orientacao?: string
          resolucao?: string
          screen_code?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          deleted_at?: string | null
          empresa_operadora_id?: string
          id?: string
          local_id?: string
          nome_tela?: string
          orientacao?: string
          resolucao?: string
          screen_code?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "telas_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "telas_local_id_fkey"
            columns: ["local_id"]
            isOneToOne: false
            referencedRelation: "locais"
            referencedColumns: ["id"]
          },
        ]
      }
      timeline: {
        Row: {
          acao: string
          contrato_id: string
          descricao: string
          empresa_operadora_id: string
          id: string
          metadata: Json | null
          status_anterior: string | null
          status_novo: string | null
          timestamp: string
          usuario_id: string | null
          usuario_nome: string
          usuario_role: string
        }
        ComputedFields: never
        Insert: {
          acao: string
          contrato_id: string
          descricao: string
          empresa_operadora_id: string
          id?: string
          metadata?: Json | null
          status_anterior?: string | null
          status_novo?: string | null
          timestamp?: string
          usuario_id?: string | null
          usuario_nome: string
          usuario_role: string
        }
        Update: {
          acao?: string
          contrato_id?: string
          descricao?: string
          empresa_operadora_id?: string
          id?: string
          metadata?: Json | null
          status_anterior?: string | null
          status_novo?: string | null
          timestamp?: string
          usuario_id?: string | null
          usuario_nome?: string
          usuario_role?: string
        }
        Relationships: [
          {
            foreignKeyName: "timeline_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timeline_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_contrato"
            referencedColumns: ["contrato_id"]
          },
          {
            foreignKeyName: "timeline_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timeline_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      unidades: {
        Row: {
          ativo: boolean
          cidade: string
          created_at: string
          endereco: string | null
          estado: string
          id: string
          nome: string
          rede_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          cidade: string
          created_at?: string
          endereco?: string | null
          estado: string
          id?: string
          nome: string
          rede_id: string
        }
        Update: {
          ativo?: boolean
          cidade?: string
          created_at?: string
          endereco?: string | null
          estado?: string
          id?: string
          nome?: string
          rede_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "unidades_rede_id_fkey"
            columns: ["rede_id"]
            isOneToOne: false
            referencedRelation: "redes"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      usuarios: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          ativo: boolean
          avatar_url: string | null
          capa_url: string | null
          cliente_id: string | null
          codigo_publico: string | null
          created_at: string
          created_by: string | null
          delete_reason: string | null
          deleted_at: string | null
          deleted_by: string | null
          department_id: string | null
          email: string
          empresa_operadora_id: string
          id: string
          is_owner: boolean | null
          limite_video_segundos: number | null
          must_change_password: boolean
          nome: string
          organization_id: string | null
          owner_locked: boolean | null
          ownership_scope: string | null
          perfil_id: string
          role_id: string | null
          status: string | null
          status_ciclo_vida: string
          telefone: string | null
          updated_at: string
          updated_by: string | null
          version: number
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          ativo?: boolean
          avatar_url?: string | null
          capa_url?: string | null
          cliente_id?: string | null
          codigo_publico?: string | null
          created_at?: string
          created_by?: string | null
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          department_id?: string | null
          email: string
          empresa_operadora_id: string
          id: string
          is_owner?: boolean | null
          limite_video_segundos?: number | null
          must_change_password?: boolean
          nome: string
          organization_id?: string | null
          owner_locked?: boolean | null
          ownership_scope?: string | null
          perfil_id: string
          role_id?: string | null
          status?: string | null
          status_ciclo_vida?: string
          telefone?: string | null
          updated_at?: string
          updated_by?: string | null
          version?: number
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          ativo?: boolean
          avatar_url?: string | null
          capa_url?: string | null
          cliente_id?: string | null
          codigo_publico?: string | null
          created_at?: string
          created_by?: string | null
          delete_reason?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          department_id?: string | null
          email?: string
          empresa_operadora_id?: string
          id?: string
          is_owner?: boolean | null
          limite_video_segundos?: number | null
          must_change_password?: boolean
          nome?: string
          organization_id?: string | null
          owner_locked?: boolean | null
          ownership_scope?: string | null
          perfil_id?: string
          role_id?: string | null
          status?: string | null
          status_ciclo_vida?: string
          telefone?: string | null
          updated_at?: string
          updated_by?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "usuarios_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "usuarios_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "usuarios_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "usuarios_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "usuarios_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "usuarios_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "usuarios_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
      visita_checkins: {
        Row: {
          agenda_visita_id: string
          checkin_lat: number | null
          checkin_lng: number | null
          checkin_timestamp: string
          checkout_timestamp: string | null
          created_at: string
          foto_comprovante_url: string | null
          id: string
          observacoes: string | null
          resultado_visita: string | null
        }
        ComputedFields: never
        Insert: {
          agenda_visita_id: string
          checkin_lat?: number | null
          checkin_lng?: number | null
          checkin_timestamp?: string
          checkout_timestamp?: string | null
          created_at?: string
          foto_comprovante_url?: string | null
          id?: string
          observacoes?: string | null
          resultado_visita?: string | null
        }
        Update: {
          agenda_visita_id?: string
          checkin_lat?: number | null
          checkin_lng?: number | null
          checkin_timestamp?: string
          checkout_timestamp?: string | null
          created_at?: string
          foto_comprovante_url?: string | null
          id?: string
          observacoes?: string | null
          resultado_visita?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "visita_checkins_agenda_visita_id_fkey"
            columns: ["agenda_visita_id"]
            isOneToOne: false
            referencedRelation: "agenda_visitas"
            referencedColumns: ["id"]
          },
        ]
      }
      widgets: {
        Row: {
          codigo_publico: string | null
          config: NonNullable<Json>
          created_at: string
          id: string
          is_active: boolean
          name: string
          thumbnail_url: string | null
          updated_at: string
          user_id: string
          widget_type: string
        }
        ComputedFields: never
        Insert: {
          codigo_publico?: string | null
          config?: NonNullable<Json>
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          thumbnail_url?: string | null
          updated_at?: string
          user_id: string
          widget_type: string
        }
        Update: {
          codigo_publico?: string | null
          config?: NonNullable<Json>
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          thumbnail_url?: string | null
          updated_at?: string
          user_id?: string
          widget_type?: string
        }
        Relationships: []
      }
    }
    Views: {
      dw_dim_campanha: {
        Row: {
          agendamento_id: string | null
          contrato_id: string | null
          empresa_operadora_id: string | null
          fim: string | null
          inicio: string | null
          insercoes_por_hora: number | null
          pedido_insercao_id: string | null
          producao_id: string | null
          status_agendamento: string | null
          titulo_campanha: string | null
        }
        ComputedFields: never
        Insert: {
          agendamento_id?: string | null
          contrato_id?: string | null
          empresa_operadora_id?: string | null
          fim?: string | null
          inicio?: string | null
          insercoes_por_hora?: number | null
          pedido_insercao_id?: string | null
          producao_id?: string | null
          status_agendamento?: string | null
          titulo_campanha?: string | null
        }
        Update: {
          agendamento_id?: string | null
          contrato_id?: string | null
          empresa_operadora_id?: string | null
          fim?: string | null
          inicio?: string | null
          insercoes_por_hora?: number | null
          pedido_insercao_id?: string | null
          producao_id?: string | null
          status_agendamento?: string | null
          titulo_campanha?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agendamentos_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agendamentos_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_contrato"
            referencedColumns: ["contrato_id"]
          },
          {
            foreignKeyName: "agendamentos_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agendamentos_pedido_insercao_id_fkey"
            columns: ["pedido_insercao_id"]
            isOneToOne: false
            referencedRelation: "pedidos_insercao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agendamentos_producao_id_fkey"
            columns: ["producao_id"]
            isOneToOne: false
            referencedRelation: "ordens_producao"
            referencedColumns: ["id"]
          },
        ]
      }
      dw_dim_cliente: {
        Row: {
          cliente_id: string | null
          codigo_cliente: number | null
          data_cadastro: string | null
          empresa_operadora_id: string | null
          status_cliente: string | null
        }
        ComputedFields: never
        Insert: {
          cliente_id?: string | null
          codigo_cliente?: number | null
          data_cadastro?: string | null
          empresa_operadora_id?: string | null
          status_cliente?: string | null
        }
        Update: {
          cliente_id?: string | null
          codigo_cliente?: number | null
          data_cadastro?: string | null
          empresa_operadora_id?: string | null
          status_cliente?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clientes_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      dw_dim_contrato: {
        Row: {
          cliente_id: string | null
          contrato_id: string | null
          created_at: string | null
          data_fim: string | null
          data_inicio: string | null
          empresa_operadora_id: string | null
          numero_contrato: string | null
          proposta_id: string | null
          status_contrato: string | null
          valor_mensal: number | null
        }
        ComputedFields: never
        Insert: {
          cliente_id?: string | null
          contrato_id?: string | null
          created_at?: string | null
          data_fim?: string | null
          data_inicio?: string | null
          empresa_operadora_id?: string | null
          numero_contrato?: string | null
          proposta_id?: string | null
          status_contrato?: string | null
          valor_mensal?: number | null
        }
        Update: {
          cliente_id?: string | null
          contrato_id?: string | null
          created_at?: string | null
          data_fim?: string | null
          data_inicio?: string | null
          empresa_operadora_id?: string | null
          numero_contrato?: string | null
          proposta_id?: string | null
          status_contrato?: string | null
          valor_mensal?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "contratos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "contratos_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_proposta_id_fkey"
            columns: ["proposta_id"]
            isOneToOne: false
            referencedRelation: "propostas"
            referencedColumns: ["id"]
          },
        ]
      }
      dw_dim_player: {
        Row: {
          empresa_operadora_id: string | null
          ip_address: string | null
          player_id: string | null
          player_key: string | null
          screen_id: string | null
          status_online: boolean | null
          ultima_comunicacao: string | null
          versao_app: string | null
        }
        ComputedFields: never
        Insert: {
          empresa_operadora_id?: string | null
          ip_address?: string | null
          player_id?: string | null
          player_key?: string | null
          screen_id?: string | null
          status_online?: boolean | null
          ultima_comunicacao?: string | null
          versao_app?: string | null
        }
        Update: {
          empresa_operadora_id?: string | null
          ip_address?: string | null
          player_id?: string | null
          player_key?: string | null
          screen_id?: string | null
          status_online?: boolean | null
          ultima_comunicacao?: string | null
          versao_app?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "players_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "players_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_tela"
            referencedColumns: ["tela_id"]
          },
          {
            foreignKeyName: "players_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "screens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "players_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "vw_offline_screens"
            referencedColumns: ["id"]
          },
        ]
      }
      dw_dim_tela: {
        Row: {
          empresa_operadora_id: string | null
          localizacao: string | null
          nome_tela: string | null
          orientacao: string | null
          resolucao: string | null
          status_tela: string | null
          tela_id: string | null
        }
        ComputedFields: never
        Insert: {
          empresa_operadora_id?: string | null
          localizacao?: string | null
          nome_tela?: string | null
          orientacao?: string | null
          resolucao?: string | null
          status_tela?: string | null
          tela_id?: string | null
        }
        Update: {
          empresa_operadora_id?: string | null
          localizacao?: string | null
          nome_tela?: string | null
          orientacao?: string | null
          resolucao?: string | null
          status_tela?: string | null
          tela_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "screens_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      dw_fact_comissao: {
        Row: {
          comissao_id: string | null
          contrato_id: string | null
          data_liberacao: string | null
          empresa_operadora_id: string | null
          porcentagem: number | null
          status_comissao: string | null
          valor_base: number | null
          valor_comissao: number | null
        }
        ComputedFields: never
        Insert: {
          comissao_id?: string | null
          contrato_id?: string | null
          data_liberacao?: string | null
          empresa_operadora_id?: string | null
          porcentagem?: number | null
          status_comissao?: string | null
          valor_base?: number | null
          valor_comissao?: number | null
        }
        Update: {
          comissao_id?: string | null
          contrato_id?: string | null
          data_liberacao?: string | null
          empresa_operadora_id?: string | null
          porcentagem?: number | null
          status_comissao?: string | null
          valor_base?: number | null
          valor_comissao?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "comissoes_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comissoes_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_contrato"
            referencedColumns: ["contrato_id"]
          },
          {
            foreignKeyName: "comissoes_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      dw_fact_exibicao: {
        Row: {
          agendamento_id: string | null
          campanha: string | null
          cliente_id: string | null
          contrato_id: string | null
          empresa_operadora_id: string | null
          insercoes_contratadas: number | null
          insercoes_realizadas: number | null
          sla_entrega_pct: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "agendamentos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agendamentos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "agendamentos_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agendamentos_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_contrato"
            referencedColumns: ["contrato_id"]
          },
          {
            foreignKeyName: "agendamentos_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      dw_fact_receita: {
        Row: {
          cliente_id: string | null
          conta_receber_id: string | null
          contrato_id: string | null
          data_recebimento: string | null
          data_vencimento: string | null
          empresa_operadora_id: string | null
          numero_parcela: number | null
          status_recebimento: string | null
          total_parcelas: number | null
          valor_contratado: number | null
          valor_pendente: number | null
          valor_recebido: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "contas_receber_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "contas_receber_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_contrato"
            referencedColumns: ["contrato_id"]
          },
          {
            foreignKeyName: "contas_receber_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      mv_daily_stats: {
        Row: {
          log_day: string | null
          screen_id: string | null
          total_plays: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_dre_consolidado: {
        Row: {
          comissoes_vendas: number | null
          custos_operacionais_rede: number | null
          ebitda: number | null
          empresa_operadora_id: string | null
          impostos_estimados: number | null
          receita_bruta: number | null
          resultado_liquido: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "fluxo_caixa_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_cobranca_completa: {
        Row: {
          cliente_id: string | null
          competencia: string | null
          contrato_id: string | null
          desconto: number | null
          dias_para_vencimento: number | null
          empresa_operadora_id: string | null
          evento: string | null
          id: string | null
          juros: number | null
          multa: number | null
          numero_documento: string | null
          public_enabled: boolean | null
          public_token: string | null
          regra_canais: string[] | null
          regra_prioridade: string | null
          regra_trigger_dias: number | null
          saldo: number | null
          status_conta_receber: string | null
          ultima_atualizacao: string | null
          valor_original: number | null
          valor_pago: number | null
          vencimento: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "contas_receber_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "contas_receber_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_contrato"
            referencedColumns: ["contrato_id"]
          },
          {
            foreignKeyName: "contas_receber_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_daily_stats: {
        Row: {
          day: string | null
          total_duration_seconds: number | null
          total_plays: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_encartes_publicos: {
        Row: {
          capa_url: string | null
          cliente_fantasia: string | null
          cliente_id: string | null
          cliente_nome: string | null
          cor_primaria: string | null
          cor_secundaria: string | null
          data_fim: string | null
          data_inicio: string | null
          descricao: string | null
          empresa_operadora_id: string | null
          encarte_id: string | null
          logo_url: string | null
          ofertas: Json | null
          titulo: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "encartes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encartes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "dw_dim_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "encartes_empresa_operadora_id_fkey"
            columns: ["empresa_operadora_id"]
            isOneToOne: false
            referencedRelation: "empresa_operadora"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_industrial_monitoring: {
        Row: {
          app_version: string | null
          connectivity_status: string | null
          cpu_temp: string | null
          custom_id: string | null
          free_space: string | null
          last_ping_at: string | null
          name: string | null
          ram_usage: string | null
          status: string | null
          uptime: string | null
        }
        ComputedFields: never
        Insert: {
          app_version?: string | null
          connectivity_status?: never
          cpu_temp?: string | null
          custom_id?: string | null
          free_space?: string | null
          last_ping_at?: string | null
          name?: string | null
          ram_usage?: string | null
          status?: string | null
          uptime?: string | null
        }
        Update: {
          app_version?: string | null
          connectivity_status?: never
          cpu_temp?: string | null
          custom_id?: string | null
          free_space?: string | null
          last_ping_at?: string | null
          name?: string | null
          ram_usage?: string | null
          status?: string | null
          uptime?: string | null
        }
        Relationships: []
      }
      vw_media_popularity: {
        Row: {
          media_id: string | null
          media_name: string | null
          play_count: number | null
          total_duration_seconds: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_offline_screens: {
        Row: {
          custom_id: string | null
          id: string | null
          last_ping_at: string | null
          name: string | null
          offline_duration: string | null
        }
        ComputedFields: never
        Insert: {
          custom_id?: string | null
          id?: string | null
          last_ping_at?: string | null
          name?: string | null
          offline_duration?: never
        }
        Update: {
          custom_id?: string | null
          id?: string | null
          last_ping_at?: string | null
          name?: string | null
          offline_duration?: never
        }
        Relationships: []
      }
      vw_screen_activity: {
        Row: {
          last_play_at: string | null
          screen_id: string | null
          total_plays: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      adicionar_midia_playlist: {
        Args: {
          p_asset_id: string
          p_duracao_segundos?: number
          p_playlist_id: string
        }
        Returns: Json
      }
      admin_midias_cancelar_liberacao: {
        Args: { p_liberacao: string }
        Returns: Json
      }
      admin_midias_cliente: { Args: { p_cliente: string }; Returns: Json }
      admin_midias_definir_padrao: { Args: { p_valor: number }; Returns: Json }
      admin_midias_definir_valor: {
        Args: { p_cliente: string; p_motivo?: string; p_valor: number }
        Returns: Json
      }
      admin_midias_liberar: {
        Args: {
          p_cliente: string
          p_data_comemorativa?: string
          p_explicacao?: string
          p_motivo: string
          p_quantidade: number
        }
        Returns: Json
      }
      admin_midias_listar_clientes: {
        Args: { p_busca?: string }
        Returns: Json
      }
      admin_unpair_screen: { Args: { p_screen_id?: string }; Returns: Json }
      agente_ia_escopo: {
        Args: Record<PropertyKey, never>
        Returns: {
          admin: boolean
          empresa: string
          papel: string
          pode_cobrar: boolean
        }[]
      }
      anunciar_no_ponto: {
        Args: { p_asset: string; p_ponto: string; p_telas?: string[] }
        Returns: Json
      }
      anunciar_no_ponto_na_zona: {
        Args: {
          p_asset: string
          p_ponto: string
          p_telas: string[]
          p_zona: number
        }
        Returns: Json
      }
      aprovar_expansao: { Args: { p_expansao_id: string }; Returns: Json }
      atualizar_preco_produto: {
        Args: {
          p_justificativa: string
          p_novo_preco: number
          p_preco_promocional?: number
          p_produto_id: string
          p_promocao_fim?: string
          p_promocao_inicio?: string
        }
        Returns: Json
      }
      atualizar_usuario_corporativo: {
        Args: {
          p_alvo_id: string
          p_nome: string
          p_perfil_id: string
          p_telefone: string
        }
        Returns: undefined
      }
      aviso_listar_vistos: { Args: Record<PropertyKey, never>; Returns: Json }
      aviso_registrar_visto: {
        Args: { p_assinatura: string; p_chave: string }
        Returns: boolean
      }
      biblioteca_adicionar_pasta_playlists: {
        Args: {
          p_duracao?: number
          p_pasta_id: string
          p_playlist_ids: string[]
        }
        Returns: Json
      }
      biblioteca_adicionar_playlist_cliente: {
        Args: { p_media_id: string; p_playlist_ids: string[] }
        Returns: Json
      }
      biblioteca_adicionar_playlists: {
        Args: { p_media_id: string; p_playlist_ids: string[] }
        Returns: Json
      }
      biblioteca_adicionar_telas: {
        Args: { p_media_id: string; p_screen_ids: string[] }
        Returns: Json
      }
      biblioteca_adicionar_telas_cliente: {
        Args: { p_media_id: string; p_screen_ids: string[] }
        Returns: Json
      }
      biblioteca_buscar: {
        Args: {
          p_busca?: string
          p_limite?: number
          p_offset?: number
          p_pasta_id?: string
          p_tipo?: string
        }
        Returns: {
          aspect_ratio: string
          created_at: string
          descricao: string
          duration_ms: number
          file_size: number
          file_type: string
          file_url: string
          item_id: string
          media_id: string
          mime_type: string
          nome: string
          pasta_id: string
          pasta_nome: string
          tags: string[]
          thumbnail_url: string
        }[]
      }
      biblioteca_copiar_item: {
        Args: { p_item_id: string; p_pasta_destino: string }
        Returns: string
      }
      biblioteca_criar_pasta: {
        Args: { p_descricao?: string; p_nome: string }
        Returns: string
      }
      biblioteca_definir_capa: {
        Args: { p_capa_url?: string; p_pasta_id: string }
        Returns: undefined
      }
      biblioteca_duplicar_pasta: {
        Args: { p_nome?: string; p_pasta_id: string }
        Returns: string
      }
      biblioteca_editar_item: {
        Args: {
          p_descricao?: string
          p_item_id: string
          p_tags?: string[]
          p_titulo: string
        }
        Returns: undefined
      }
      biblioteca_excluir_item: {
        Args: { p_item_id: string }
        Returns: undefined
      }
      biblioteca_excluir_item_definitivo: {
        Args: { p_item_id: string }
        Returns: Json
      }
      biblioteca_excluir_pasta: {
        Args: { p_pasta_id: string }
        Returns: undefined
      }
      biblioteca_excluir_pasta_definitivo: {
        Args: { p_pasta_id: string }
        Returns: Json
      }
      biblioteca_listar_pastas: {
        Args: Record<PropertyKey, never>
        Returns: {
          capa_url: string
          descricao: string
          id: string
          imagens: number
          nome: string
          ordem: number
          total: number
          videos: number
        }[]
      }
      biblioteca_lixeira: { Args: Record<PropertyKey, never>; Returns: Json }
      biblioteca_minhas_playlists: {
        Args: { p_busca?: string; p_limite?: number }
        Returns: {
          id: string
          itens: number
          nome: string
          telas: number
        }[]
      }
      biblioteca_minhas_telas: {
        Args: { p_busca?: string; p_limite?: number }
        Returns: {
          ativa: boolean
          id: string
          motivo: string
          nome: string
          playlist_id: string
          playlist_nome: string
          pode_adicionar: boolean
        }[]
      }
      biblioteca_mover_item: {
        Args: { p_item_id: string; p_pasta_destino: string }
        Returns: undefined
      }
      biblioteca_playlists_cliente: {
        Args: { p_busca?: string; p_limite?: number }
        Returns: {
          id: string
          itens: number
          nome: string
          publicada: boolean
          status: string
        }[]
      }
      biblioteca_renomear_pasta: {
        Args: { p_nome: string; p_pasta_id: string }
        Returns: undefined
      }
      biblioteca_restaurar_item: {
        Args: { p_item_id: string }
        Returns: undefined
      }
      biblioteca_restaurar_pasta: {
        Args: { p_pasta_id: string }
        Returns: string
      }
      biblioteca_telas_cliente: {
        Args: { p_busca?: string; p_limite?: number }
        Returns: {
          id: string
          nome: string
          playlist_cliente_id: string
          playlist_nome: string
          ponto_nome: string
        }[]
      }
      biblioteca_vincular_midias: {
        Args: { p_media_ids: string[]; p_pasta_id: string }
        Returns: number
      }
      buscar_conta_por_documento: {
        Args: { p_doc: string }
        Returns: {
          billing_origin_type: string | null
          cliente_id: string | null
          codigo_operacional: string
          competencia_date: string | null
          contrato_id: string | null
          created_at: string
          currency: string
          data_recebimento: string | null
          data_vencimento: string
          empresa_operadora_id: string | null
          expansao_id: string | null
          gerada_automaticamente: boolean
          id: string
          idempotency_key: string | null
          inter_codigo_solicitacao: string | null
          inter_lock_timestamp: string | null
          inter_nosso_numero: string | null
          inter_pix_copia_e_cola: string | null
          inter_pix_e2e_id: string | null
          inter_pix_horario: string | null
          inter_pix_location: string | null
          inter_pix_lock_timestamp: string | null
          inter_pix_status: string | null
          inter_pix_txid: string | null
          inter_pix_valor_recebido: number | null
          inter_seu_numero: string | null
          inter_status: string | null
          inter_txid: string | null
          issue_date: string | null
          metodo_cobranca: string | null
          metodos_gateway: string[] | null
          notes: string | null
          numero_documento: string | null
          numero_parcela: number
          payment_date: string | null
          public_enabled: boolean | null
          public_identifier: string
          public_token: string | null
          recorrencia: string | null
          saldo: number | null
          situacao_cobranca: string
          status: string
          total_parcelas: number
          updated_at: string
          valor: number
          valor_pago: number
        }[]
        SetofOptions: {
          from: "*"
          to: "contas_receber"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      buscar_tela_por_codigo: {
        Args: { p_codigo: string }
        Returns: {
          app_version: string | null
          audio_enabled: boolean | null
          bloqueada_por_inadimplencia: boolean
          bloqueio_auto_liberado_em: string | null
          bound_device_id: string | null
          cadastrada_por: string | null
          cadastrada_por_papel: string | null
          capa_url: string | null
          cidade: string | null
          cliente_id: string | null
          cobranca_id: string | null
          codigo_operacional: string
          cpu_temp: string | null
          created_at: string
          criada_por_gestor: boolean
          custom_id: string | null
          description: string | null
          device_type: string | null
          empresa_operadora_id: string | null
          endereco_instalacao: string | null
          estado: string | null
          foto_local_url: string | null
          free_space: string | null
          giro_quadro: number
          hardware_version: string | null
          id: string
          ip_address: string | null
          is_active: boolean
          last_action: string | null
          last_action_at: string | null
          last_action_value: string | null
          last_ping_at: string | null
          last_screenshot_at: string | null
          last_screenshot_type: string | null
          last_screenshot_url: string | null
          local_instalacao: string | null
          location: string | null
          name: string
          orientation: string | null
          player_id: string | null
          playlist_id: string | null
          ponto_id: string | null
          radio_ativa: boolean
          radio_playlist_id: string | null
          radio_volume: number
          ram_usage: string | null
          resolution: string | null
          rotacao_tela: number
          saved_playlist_id: string | null
          status: string | null
          status_grade: string | null
          status_note: string | null
          tamanho_polegadas: number | null
          tipo_tela: string
          updated_at: string
          uptime: string | null
          user_id: string | null
          valor_anuncio: number | null
          version: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "screens"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      calcular_preco_onboarding: {
        Args: { p_duracao_meses?: number; p_unidade_ids: string[] }
        Returns: Json
      }
      can_access_client_data: {
        Args: { p_empresa_id?: string; p_user_id?: string }
        Returns: boolean
      }
      can_access_midia: {
        Args: { p_empresa_id?: string; p_user_id?: string }
        Returns: boolean
      }
      can_read_contrato: {
        Args: {
          p_empresa_id?: string
          p_representante_id?: string
          p_user_id?: string
        }
        Returns: boolean
      }
      central_notificacoes_dispensar: {
        Args: { p_ids?: string[] }
        Returns: number
      }
      central_notificacoes_marcar_lidas: {
        Args: { p_ids?: string[] }
        Returns: number
      }
      concluir_troca_senha_obrigatoria: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      confirmar_video_playlist_pago: {
        Args: {
          p_asset_id: string
          p_cobranca_id: string
          p_duracao_segundos?: number
          p_playlist_id: string
        }
        Returns: Json
      }
      content_esportes_news_preview: { Args: { p_config: Json }; Returns: Json }
      content_esportes_preview: {
        Args: { p_config: Json; p_referencia?: string }
        Returns: Json
      }
      content_esportes_ultima_data_com_jogos: {
        Args: { p_config: Json }
        Returns: string
      }
      content_get_news_items: {
        Args: { p_category_slug?: string; p_limite?: number }
        Returns: {
          article_url: string
          category_nome: string
          category_slug: string
          id: string
          image_url: string
          published_at: string
          source_name: string
          source_url: string
          summary: string
          title: string
        }[]
      }
      content_get_sports_fixtures: {
        Args: {
          p_competition_slug?: string
          p_max_results?: number
          p_max_upcoming?: number
          p_mode?: string
        }
        Returns: {
          away_score: number
          away_team_logo: string
          away_team_name: string
          competition_logo: string
          competition_nome: string
          competition_slug: string
          fixture_id: string
          home_score: number
          home_team_logo: string
          home_team_name: string
          kickoff_brasilia: string
          match_date: string
          rodada: string
          status: string
          status_display: string
        }[]
      }
      content_get_today_fixtures: {
        Args: Record<PropertyKey, never>
        Returns: {
          away_score: number
          away_team_name: string
          competition_nome: string
          competition_slug: string
          fixture_id: string
          home_score: number
          home_team_name: string
          kickoff_brasilia: string
          kickoff_hora: string
          status: string
          status_display: string
        }[]
      }
      content_news_marcar_exibido: {
        Args: { p_item_id: string }
        Returns: undefined
      }
      content_noticias_preview: { Args: { p_config: Json }; Returns: Json }
      content_seed_biblioteca_pastas_padrao: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      content_seed_news_categories: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      content_seed_sports_competitions: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      content_sports_painel: { Args: Record<PropertyKey, never>; Returns: Json }
      content_sports_times_publicados: {
        Args: Record<PropertyKey, never>
        Returns: {
          competicao: string
          nome: string
        }[]
      }
      content_touch_widgets: { Args: { p_tipo: string }; Returns: number }
      conteudo_auto_aposentar: { Args: { p_conteudo: string }; Returns: Json }
      conteudo_auto_estado: { Args: { p_conteudo: string }; Returns: Json }
      conteudo_auto_publicar: {
        Args: { p_conteudo: string; p_itens: Json }
        Returns: Json
      }
      conteudo_esportes_dados: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      criar_cobranca_tela: {
        Args: { p_empresa_operadora_id: string; p_gestor_user_id: string }
        Returns: Json
      }
      criar_contrato_onboarding: {
        Args: {
          p_data_inicio?: string
          p_duracao_meses?: number
          p_forma_pagamento?: string
          p_sessao_id: string
          p_unidade_ids: string[]
        }
        Returns: Json
      }
      criar_playlist_cliente: {
        Args: { p_descricao?: string; p_nome: string }
        Returns: string
      }
      criar_ponto_parceiro_prospeccao: {
        Args: { p_dados: Json }
        Returns: Json
      }
      criar_tela_gestor: {
        Args: {
          p_capa_url?: string
          p_cobranca_id: string
          p_empresa_operadora_id: string
          p_localizacao?: string
          p_nome: string
          p_orientacao?: string
          p_rotacao?: number
          p_usuario_id?: string
        }
        Returns: Json
      }
      criar_usuario_corporativo: {
        Args: {
          p_cliente_id?: string
          p_email: string
          p_nome: string
          p_perfil_id: string
          p_telefone: string
          p_uid: string
        }
        Returns: string
      }
      current_device_id: { Args: Record<PropertyKey, never>; Returns: string }
      decidir_reset_senha: {
        Args: {
          p_aprovar: boolean
          p_motivo?: string
          p_solicitacao_id: string
        }
        Returns: Json
      }
      decidir_solicitacao_acesso: {
        Args: { p_decisao: string; p_motivo?: string; p_solicitacao_id: string }
        Returns: Json
      }
      delete_old_logs: { Args: Record<PropertyKey, never>; Returns: undefined }
      desbloquear_cliente: {
        Args: { p_cliente_id: string; p_motivo?: string }
        Returns: Json
      }
      despublicar_playlist_do_ponto: {
        Args: { p_playlist_id: string; p_ponto_id: string }
        Returns: number
      }
      enfileirar_job: {
        Args: {
          p_available_at?: string
          p_empresa_operadora_id: string
          p_event_name: string
          p_idempotency_key?: string
          p_max_tentativas?: number
          p_payload?: Json
          p_priority?: string
        }
        Returns: Json
      }
      fluxo_caixa_lancar: {
        Args: {
          p_categoria: string
          p_data: string
          p_descricao: string
          p_realizado?: boolean
          p_tipo: string
          p_valor: number
        }
        Returns: Json
      }
      fluxo_caixa_remover: { Args: { p_id: string }; Returns: boolean }
      fn_admin_da_empresa_do_usuario: {
        Args: { p_user: string }
        Returns: boolean
      }
      fn_alertas_dispositivos: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          is_online: boolean
          last_heartbeat: string
          last_seen: string
          model: string
          name: string
          screen_id: string
          storage_available: number
          tela: string
        }[]
      }
      fn_anunciante_exibicoes_base: {
        Args: { p_cliente: string; p_desde: string }
        Returns: {
          agendamento_id: string
          dia: string
          media_id: string
          qtd: number
          screen_id: string
          ultima: string
        }[]
      }
      fn_aparelhos_para_vincular: { Args: { p_tela: string }; Returns: Json }
      fn_aplicar_bloqueio_inadimplencia: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_aplicar_suspensao_contratos: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_apurar_repasse_parceiro: {
        Args: { p_conta_receber_id: string }
        Returns: Json
      }
      fn_aspecto_da_tela: { Args: { p_orientacao: string }; Returns: string }
      fn_assinar_contrato: {
        Args: {
          p_assinatura_id: string
          p_document_hash?: string
          p_ip?: string
          p_pdf_assinado_key?: string
          p_signatario_cpf_cnpj?: string
          p_signatario_email?: string
          p_signatario_nome?: string
          p_user_agent?: string
        }
        Returns: Json
      }
      fn_assinar_contrato_pela_empresa: {
        Args: { p_contrato: string; p_dados: Json }
        Returns: Json
      }
      fn_atualizar_ponto_parceiro: {
        Args: { p_dados: Json; p_ponto: string }
        Returns: Json
      }
      fn_atualizar_valor_tela: {
        Args: { p_tela: string; p_valor: number }
        Returns: Json
      }
      fn_avisar_cliente: {
        Args: {
          p_cliente: string
          p_entidade_id: string
          p_entidade_tipo: string
          p_mensagem: string
          p_prioridade?: string
          p_severidade?: string
          p_tenant: string
          p_tipo: string
          p_titulo: string
        }
        Returns: number
      }
      fn_biblioteca_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      fn_biblioteca_exigir_admin: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      fn_biblioteca_item_do_tenant: {
        Args: { p_item_id: string; p_na_lixeira: boolean; p_tenant: string }
        Returns: {
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          descricao: string | null
          id: string
          media_id: string
          ordem: number
          pasta_id: string
          tags: string[]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "biblioteca_itens"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      fn_biblioteca_item_playlist_cliente: {
        Args: { p_cliente: string; p_media_id: string; p_playlist_id: string }
        Returns: boolean
      }
      fn_biblioteca_nome_livre: {
        Args: { p_nome: string; p_tenant: string }
        Returns: string
      }
      fn_biblioteca_nome_valido: { Args: { p_nome: string }; Returns: string }
      fn_biblioteca_purgar_midias: {
        Args: { p_media_ids: string[] }
        Returns: Json
      }
      fn_biblioteca_tenant: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      fn_brl: { Args: { p_valor: number }; Returns: string }
      fn_cadastrar_cliente_atomo: {
        Args: {
          p_bairro?: string
          p_cargo_representante?: string
          p_cep?: string
          p_cidade?: string
          p_cnpj?: string
          p_complemento?: string
          p_contato_cargo?: string
          p_contato_email?: string
          p_contato_nome?: string
          p_contato_telefone?: string
          p_email?: string
          p_empresa_operadora_id: string
          p_estado?: string
          p_logradouro?: string
          p_nome_fantasia?: string
          p_numero?: string
          p_observacoes?: string
          p_razao_social?: string
          p_representante_id?: string
          p_representante_legal?: string
          p_segmento?: string
          p_status?: string
          p_telefone?: string
          p_whatsapp?: string
        }
        Returns: Json
      }
      fn_cadastrar_cliente_com_contrato: {
        Args: {
          p_bairro: string
          p_cargo_representante: string
          p_cep: string
          p_cidade: string
          p_cnpj: string
          p_complemento: string
          p_contato_cargo: string
          p_contato_email: string
          p_contato_nome: string
          p_contato_telefone: string
          p_email: string
          p_empresa_operadora_id: string
          p_estado: string
          p_logradouro: string
          p_nome_fantasia: string
          p_numero: string
          p_observacoes: string
          p_razao_social: string
          p_representante_id: string
          p_representante_legal: string
          p_segmento: string
          p_status: string
          p_telefone: string
          p_whatsapp: string
        }
        Returns: Json
      }
      fn_cadastrar_ponto_parceiro_com_contrato: {
        Args: { p_dados: Json }
        Returns: Json
      }
      fn_campanha_sincronizar_anuncios: {
        Args: { p_campanha: string }
        Returns: number
      }
      fn_campanha_visivel: { Args: { p_campanha_id: string }; Returns: boolean }
      fn_campanhas_sincronizar_periodo: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      fn_can_access_data: { Args: { p_user_id?: string }; Returns: boolean }
      fn_can_login: { Args: { p_user_id?: string }; Returns: boolean }
      fn_check_pairing_status: {
        Args: { p_identity_hash: string }
        Returns: Json
      }
      fn_cliente_inadimplente_desde: {
        Args: { p_cliente: string }
        Returns: string
      }
      fn_cobranca_do_anuncio: {
        Args: { p_anuncio: string; p_vencimento?: string }
        Returns: string
      }
      fn_content_news_expirar: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      fn_contrato_em_atraso: { Args: { p_contrato: string }; Returns: boolean }
      fn_contrato_em_dia: { Args: { p_cliente: string }; Returns: boolean }
      fn_contratos_aguardando_empresa: {
        Args: Record<PropertyKey, never>
        Returns: {
          cliente_assinou_em: string
          contrato_id: string
          criado_em: string
          numero_contrato: string
          parte: string
          tipo_contrato: string
        }[]
      }
      fn_criar_cobranca_jit_expansao: {
        Args: {
          p_cliente_id: string
          p_composition_hash?: string
          p_empresa_operadora_id: string
          p_idempotency_key: string
          p_itens: Json
          p_vencimento_dias?: number
        }
        Returns: Json
      }
      fn_criar_modelo_contrato_template: {
        Args: {
          p_codigo_template: string
          p_conteudo_html: string
          p_descricao?: string
          p_empresa_operadora_id?: string
          p_is_default?: boolean
          p_nome: string
          p_tipo_contrato: string
        }
        Returns: Json
      }
      fn_criar_nova_versao_contrato_template: {
        Args: {
          p_novo_conteudo_html: string
          p_novo_nome?: string
          p_template_id: string
        }
        Returns: Json
      }
      fn_criar_telas_do_ponto: {
        Args: { p_ponto: string; p_telas: Json }
        Returns: Json
      }
      fn_dashboard_completo: { Args: { p_offline_min?: number }; Returns: Json }
      fn_dashboard_resumo_anunciante: {
        Args: { p_dias_vencer?: number; p_tz?: string }
        Returns: Json
      }
      fn_dashboard_resumo_gestor: {
        Args: { p_offline_min?: number; p_tz?: string }
        Returns: Json
      }
      fn_dashboard_resumo_midias_owner: {
        Args: { p_offline_min?: number; p_tz?: string }
        Returns: Json
      }
      fn_dashboard_resumo_owner: {
        Args: { p_dias_vencer?: number; p_offline_min?: number; p_tz?: string }
        Returns: Json
      }
      fn_dashboard_resumo_representante: {
        Args: { p_dias_vencer?: number; p_tz?: string }
        Returns: Json
      }
      fn_definir_cliente_publico: {
        Args: { p_cliente: string; p_exibir: boolean }
        Returns: boolean
      }
      fn_definir_contrato_template_padrao: {
        Args: { p_template_id: string }
        Returns: Json
      }
      fn_definir_limite_video: {
        Args: { p_segundos: number; p_usuario: string }
        Returns: Json
      }
      fn_definir_som_da_tela: {
        Args: {
          p_modo: string
          p_radio?: string
          p_screen: string
          p_volume?: number
        }
        Returns: Json
      }
      fn_device_attest: {
        Args: { p_identity_hash: string; p_screen_id: string }
        Returns: Json
      }
      fn_device_bind: {
        Args: { p_identity_hash: string; p_model?: string; p_screen_id: string }
        Returns: Json
      }
      fn_device_heartbeat_v2: {
        Args: {
          p_battery_health?: string
          p_battery_level?: number
          p_battery_status?: string
          p_battery_temperature?: number
          p_connection_status?: string
          p_cpu_temperature_celsius?: number
          p_cpu_usage_percent?: number
          p_current_media_id?: string
          p_current_playlist_id?: string
          p_identity_hash: string
          p_ip_address?: string
          p_last_playback_at?: string
          p_last_playback_error?: string
          p_last_sync_at?: string
          p_media_count?: number
          p_memory_free_mb?: number
          p_memory_total_mb?: number
          p_memory_usage_percent?: number
          p_memory_used_mb?: number
          p_network_type?: string
          p_pending_media_count?: number
          p_playback_error_count?: number
          p_screen_id: string
          p_storage_free_mb?: number
          p_storage_total_mb?: number
          p_storage_used_mb?: number
          p_sync_status?: string
          p_telemetry_protocol_version?: string
          p_temperature_celsius?: number
          p_temperature_source?: string
          p_thermal_status?: string
          p_uptime_seconds?: number
          p_wifi_signal_dbm?: number
        }
        Returns: Json
      }
      fn_device_register_extended: {
        Args: {
          p_android_id?: string
          p_architecture?: string
          p_brand?: string
          p_cpu_cores?: number
          p_cpu_model?: string
          p_device_type?: string
          p_gpu?: string
          p_identity_hash: string
          p_manufacturer?: string
          p_model?: string
          p_os_sdk?: number
          p_os_version?: string
          p_player_version?: string
          p_ram_total_mb?: number
          p_screen_density?: number
          p_screen_height?: number
          p_screen_id: string
          p_screen_refresh_rate?: number
          p_screen_width?: number
          p_serial_number?: string
          p_storage_total_mb?: number
          p_telemetry_protocol_version?: string
        }
        Returns: Json
      }
      fn_device_revoke: { Args: { p_device_id: string }; Returns: Json }
      fn_device_telemetry_batch: {
        Args: {
          p_identity_hash: string
          p_screen_id: string
          p_telemetry: Json
        }
        Returns: Json
      }
      fn_dispensar_alerta_dispositivo: {
        Args: { p_device?: string }
        Returns: number
      }
      fn_eh_owner_ou_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      fn_esportes_tem_jogos_na_janela: {
        Args: { p_config: Json }
        Returns: boolean
      }
      fn_excluir_contrato_atomo: {
        Args: { p_contrato_id: string; p_motivo: string }
        Returns: Json
      }
      fn_excluir_contrato_template: {
        Args: { p_template_id: string }
        Returns: Json
      }
      fn_excluir_layout_da_tela: {
        Args: { p_screen: string }
        Returns: boolean
      }
      fn_excluir_registro: {
        Args: { p_id: string; p_tipo: string }
        Returns: Json
      }
      fn_excluir_usuario: { Args: { p_usuario: string }; Returns: Json }
      fn_externo_ve_aparelho: { Args: { p_aparelho: string }; Returns: boolean }
      fn_externo_ve_tela: { Args: { p_tela: string }; Returns: boolean }
      fn_financeiro_resumo: {
        Args: { p_fim?: string; p_inicio?: string }
        Returns: Json
      }
      fn_financeiro_tenant: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      fn_fleet_to_ts: { Args: { p: string }; Returns: string }
      fn_fleet_to_uuid: { Args: { p: string }; Returns: string }
      fn_fluxo_sincronizar_comissao: {
        Args: { p_id: string }
        Returns: undefined
      }
      fn_fluxo_sincronizar_conta: { Args: { p_id: string }; Returns: undefined }
      fn_gerar_numero_contrato_atomo: {
        Args: { p_empresa_operadora_id: string }
        Returns: string
      }
      fn_gerar_numero_op: {
        Args: { p_empresa_operadora_id: string }
        Returns: string
      }
      fn_gerar_numero_pi: {
        Args: { p_empresa_operadora_id: string }
        Returns: string
      }
      fn_get_user_security_context: {
        Args: { p_user_id?: string }
        Returns: {
          cargo_nome: string
          empresa_operadora_id: string
          status_ciclo_vida: string
        }[]
      }
      fn_gravar_dados_cadastro_ponto: {
        Args: { p_dados: Json; p_ponto: string }
        Returns: undefined
      }
      fn_inter_marcar_conciliado: {
        Args: { p_identificador: string; p_invalido?: boolean; p_tipo: string }
        Returns: undefined
      }
      fn_inter_proximos_conciliar: {
        Args: { p_max?: number; p_tipo: string }
        Returns: {
          e2e: string
          identificador: string
        }[]
      }
      fn_launcher_empresa_do_usuario: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      fn_link_device_to_screen: {
        Args: { p_pairing_code: string; p_screen_id: string }
        Returns: Json
      }
      fn_media_biblioteca_disponivel: {
        Args: { p_media_id: string }
        Returns: boolean
      }
      fn_media_biblioteca_visivel: {
        Args: { p_media_id: string }
        Returns: boolean
      }
      fn_media_duracao_item: { Args: { p_media_id: string }; Returns: number }
      fn_meus_clientes: { Args: Record<PropertyKey, never>; Returns: string[] }
      fn_midias_em_analise: { Args: Record<PropertyKey, never>; Returns: Json }
      fn_midias_exigir_admin: { Args: { p_cliente?: string }; Returns: string }
      fn_moderar_midia: {
        Args: { p_aprovar: boolean; p_asset: string; p_motivo?: string }
        Returns: Json
      }
      fn_obter_template_padrao: {
        Args: { p_empresa_operadora_id: string; p_tipo_contrato: string }
        Returns: {
          codigo_template: string
          conteudo_html: string
          id: string
          nome: string
          versao: number
        }[]
      }
      fn_ota_assinatura: {
        Args: { p_comando: string; p_expira: number; p_tela: string }
        Returns: string
      }
      fn_ota_pedido_assinado: { Args: { p_tela: string }; Returns: boolean }
      fn_pasta_suportada_no_aparelho: {
        Args: { p_device_id: string }
        Returns: boolean
      }
      fn_pedir_instalacao_agora: { Args: { p_tela: string }; Returns: string }
      fn_perfil_cliente_externo: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      fn_perfil_sem_gestao_de_telas: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      fn_perfil_so_proprias_telas: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      fn_playback_por_zona: {
        Args: {
          p_from: string
          p_screen_id: string
          p_to: string
          p_tz?: string
        }
        Returns: {
          exibicoes: number
          midias: number
          segundos: number
          zona_nome: string
          zona_numero: number
        }[]
      }
      fn_playback_stats: {
        Args: {
          p_bucket?: string
          p_from: string
          p_screen_id: string
          p_to: string
          p_tz?: string
        }
        Returns: {
          bucket: string
          total: number
        }[]
      }
      fn_playback_stats_zona: {
        Args: {
          p_bucket?: string
          p_from: string
          p_screen_id: string
          p_to: string
          p_tz?: string
          p_zona?: number
        }
        Returns: {
          bucket: string
          total: number
        }[]
      }
      fn_playback_totals: {
        Args: { p_screen_ids: string[] }
        Returns: {
          last_at: string
          screen_id: string
          total: number
        }[]
      }
      fn_player_can_access_screen: {
        Args: { p_screen_id: string }
        Returns: boolean
      }
      fn_player_can_access_screen_text:
        | {
            Args: { p_screen_id: string }
            Returns: {
              error: true
            } & "Could not choose the best candidate function between: public.fn_player_can_access_screen_text(p_screen_id => text), public.fn_player_can_access_screen_text(p_screen_id => uuid). Try renaming the parameters or the function itself in the database so function overloading can be resolved"
          }
        | {
            Args: { p_screen_id: string }
            Returns: {
              error: true
            } & "Could not choose the best candidate function between: public.fn_player_can_access_screen_text(p_screen_id => text), public.fn_player_can_access_screen_text(p_screen_id => uuid). Try renaming the parameters or the function itself in the database so function overloading can be resolved"
          }
      fn_player_itens_da_playlist: {
        Args: {
          p_com_anuncios?: boolean
          p_device_id: string
          p_playlist: string
          p_screen: string
          p_zona?: number
        }
        Returns: Json
      }
      fn_player_launcher: { Args: Record<PropertyKey, never>; Returns: Json }
      fn_player_launcher_apps: {
        Args: { p_aparelho: string; p_apps: Json }
        Returns: Json
      }
      fn_player_minha_marca: { Args: Record<PropertyKey, never>; Returns: Json }
      fn_player_registrar_desempenho_video: {
        Args: { p: Json }
        Returns: boolean
      }
      fn_player_registrar_exibicoes: {
        Args: { p_device_id: string; p_identifier: string; p_registros: Json }
        Returns: Json
      }
      fn_player_registrar_exibicoes_v2: {
        Args: { p_eventos: Json }
        Returns: Json
      }
      fn_player_report_telemetry: {
        Args: {
          p_cpu_usage?: number
          p_ip_address?: string
          p_memory_usage?: number
          p_screen_id: string
          p_storage_free_mb?: number
          p_temp_celsius?: number
          p_versao_app?: string
        }
        Returns: Json
      }
      fn_player_sabe_trocar_tela: { Args: { p: string }; Returns: boolean }
      fn_player_tela_do_aparelho: {
        Args: { p_aparelho: string }
        Returns: Json
      }
      fn_pode_gerenciar_tela: { Args: { p_tela: string }; Returns: boolean }
      fn_pode_gerir_layout_da_tela: {
        Args: { p_screen: string }
        Returns: boolean
      }
      fn_pode_ver_todas_as_contas: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      fn_portal_anunciante_insercoes: {
        Args: { p_dias?: number }
        Returns: Json
      }
      fn_portal_anunciante_vitrine: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_r2_validate_object_scope: {
        Args: { p_object_key: string }
        Returns: boolean
      }
      fn_reavaliar_bloqueio_cliente: {
        Args: { p_cliente: string }
        Returns: Json
      }
      fn_reavaliar_suspensao_contrato: {
        Args: { p_contrato: string }
        Returns: string
      }
      fn_recalcular_ponto: { Args: { p_ponto: string }; Returns: undefined }
      fn_rede_por_estabelecimento: {
        Args: { p_offline_min?: number }
        Returns: Json
      }
      fn_rede_por_uf: { Args: Record<PropertyKey, never>; Returns: Json }
      fn_rede_presenca: { Args: Record<PropertyKey, never>; Returns: Json }
      fn_rede_publica: { Args: Record<PropertyKey, never>; Returns: Json }
      fn_registrar_pagamento_inter: {
        Args: {
          p_conta: string
          p_data: string
          p_e2e?: string
          p_meio: string
          p_transacao: string
          p_txid?: string
          p_valor_recebido: number
        }
        Returns: Json
      }
      fn_registrar_telas_anunciante: {
        Args: { p_cliente: string; p_selecao: Json; p_valor_negociado?: number }
        Returns: Json
      }
      fn_registrar_visualizacao_assinatura: {
        Args: { p_assinatura_id: string; p_ip?: string; p_user_agent?: string }
        Returns: Json
      }
      fn_release_liberada_para_todos: {
        Args: { p_percent: number; p_telas: string[] }
        Returns: boolean
      }
      fn_renovar_anuncios_ponto: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_request_pairing_code: {
        Args: { p_device_model?: string; p_identity_hash: string }
        Returns: Json
      }
      fn_salvar_layout_da_tela: {
        Args: {
          p_altura: number
          p_ativo?: boolean
          p_cor_fundo?: string
          p_largura: number
          p_screen: string
          p_zonas?: Json
        }
        Returns: Json
      }
      fn_salvar_tela_parceira: {
        Args: { p_dados: Json; p_ponto: string; p_tela: string }
        Returns: Json
      }
      fn_save_playlist_items: {
        Args: { p_items: Json; p_playlist_id: string }
        Returns: Json
      }
      fn_server_now: { Args: Record<PropertyKey, never>; Returns: string }
      fn_tela_com_aparelho_parado: {
        Args: { p_ultimo_sinal: string }
        Returns: boolean
      }
      fn_tela_em_pe: {
        Args: { p_orientation: string; p_resolution: string }
        Returns: boolean
      }
      fn_tela_exibiu_midia_do_usuario: {
        Args: { p_tela: string }
        Returns: boolean
      }
      fn_telas_sem_reproducao: {
        Args: Record<PropertyKey, never>
        Returns: {
          app_version: string
          causa: string
          motivo: string
          o_que_fazer: string
          screen_id: string
          tela: string
          ultima_exibicao: string
          ultimo_sinal: string
        }[]
      }
      fn_toggle_contrato_template_ativo: {
        Args: { p_ativo: boolean; p_template_id: string }
        Returns: Json
      }
      fn_usuario_eh_anunciante: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      fn_valor_midia_cliente: { Args: { p_cliente: string }; Returns: number }
      fn_versao_do_player: { Args: { p: string }; Returns: number[] }
      fn_vincular_aparelho_na_tela: {
        Args: { p_aparelho: string; p_tela: string }
        Returns: Json
      }
      fn_visao_conta_detalhe: { Args: { p_usuario: string }; Returns: Json }
      fn_visao_contas: { Args: Record<PropertyKey, never>; Returns: Json }
      fn_widget_campanha_dados: {
        Args: { p_campanha_id: string }
        Returns: Json
      }
      fn_widget_config_resolvido: {
        Args: { p_config: Json; p_type: string }
        Returns: Json
      }
      fn_widget_esportes_dados: {
        Args: { p_config: Json; p_referencia?: string }
        Returns: Json
      }
      fn_widget_esportes_news_dados: { Args: { p_config: Json }; Returns: Json }
      fn_widget_noticias_dados: { Args: { p_config: Json }; Returns: Json }
      fn_widget_oferta_dados: { Args: { p_oferta_id: string }; Returns: Json }
      fn_widget_pode_exibir: {
        Args: { p_config: Json; p_type: string }
        Returns: boolean
      }
      fn_widget_suportado_no_aparelho: {
        Args: { p_device_id: string; p_type: string }
        Returns: boolean
      }
      gerar_cobrancas_recorrentes: {
        Args: { p_empresa_operadora_id?: string; p_meses_frente?: number }
        Returns: Json
      }
      gerar_codigo_conta: { Args: { p_id: string }; Returns: string }
      gerar_codigo_tela: { Args: { p_id: string }; Returns: string }
      gerar_codigo_tela_novo: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      gerar_identificador_publico: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      gerar_numero_documento: {
        Args: { p_ano?: number; p_tenant_id: string; p_tipo: string }
        Returns: string
      }
      gerenciar_autonomia: {
        Args: { p_alvo_id: string; p_conceder: boolean; p_permissoes: string[] }
        Returns: undefined
      }
      gerenciar_representante: {
        Args: {
          p_acao: string
          p_banco_agencia?: string
          p_banco_conta?: string
          p_banco_nome?: string
          p_chave_pix?: string
          p_comissao_porcentagem?: number
          p_cpf_cnpj?: string
          p_razao_social?: string
          p_representante_id: string
        }
        Returns: Json
      }
      get_authorized_screens_for_player:
        | { Args: Record<PropertyKey, never>; Returns: Json }
        | { Args: { payload: Json }; Returns: Json }
      get_central_acessos_dashboard: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_current_user_tenant_ids: {
        Args: Record<PropertyKey, never>
        Returns: {
          emp_id: string
          is_sys_owner: boolean
          org_id: string
        }[]
      }
      get_desempenho_representante_detalhe: {
        Args: {
          p_periodo_fim?: string
          p_periodo_inicio?: string
          p_representante_id: string
        }
        Returns: Json
      }
      get_desempenho_representantes: {
        Args: {
          p_empresa_operadora_id?: string
          p_ordenar?: string
          p_periodo_fim?: string
          p_periodo_inicio?: string
          p_representante_id?: string
        }
        Returns: Json
      }
      get_kpis_portal_anunciante: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_kpis_prospeccao_representante: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_latest_app_release: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_latest_app_release_v2: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_my_admin_permissions: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      get_player_layout_for_screen: {
        Args: { p_device_id: string; p_identifier: string }
        Returns: Json
      }
      get_player_playlist_for_screen:
        | { Args: { p_device_id: string; p_identifier: string }; Returns: Json }
        | { Args: { payload: Json }; Returns: Json }
      get_player_radio_for_screen: {
        Args: { p_device_id: string; p_identifier: string }
        Returns: Json
      }
      get_screen_stats: {
        Args: {
          end_date: string
          period: string
          start_date: string
          target_screen_id: string
        }
        Returns: {
          label: string
          value: number
        }[]
      }
      get_solicitacao_aprovacao: {
        Args: { p_request_id: string; p_token_hash: string }
        Returns: {
          approval_token_expires_at: string
          approval_used_at: string
          approved_at: string
          auth_user_id: string
          created_at: string
          dados_cadastro: Json
          email_usuario: string
          empresa_operadora_id: string
          id: string
          motivo_rejeicao: string
          nome_usuario: string
          rejected_at: string
          status: string
          telefone: string
          tipo_acesso: string
          updated_at: string
          usuario_id: string
        }[]
      }
      get_tenant_id: { Args: Record<PropertyKey, never>; Returns: string }
      get_user_cliente_id: { Args: Record<PropertyKey, never>; Returns: string }
      get_user_empresa_operadora_id: {
        Args: { p_user_id: string }
        Returns: string
      }
      get_user_representante_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_user_role: { Args: Record<PropertyKey, never>; Returns: string }
      get_user_tenant_id: { Args: Record<PropertyKey, never>; Returns: string }
      has_admin_permission: { Args: { p_permissao: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_active_user: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_central_privileged: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_conversa_participante: {
        Args: { p_conversa_id: string }
        Returns: boolean
      }
      is_internal_role: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_owner: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_owner_or_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      listar_equipe_cliente: {
        Args: Record<PropertyKey, never>
        Returns: {
          ativo: boolean
          created_at: string
          email: string
          must_change_password: boolean
          nome: string
          perfil: string
          status: string
          telefone: string
          usuario_id: string
        }[]
      }
      listar_estabelecimentos_disponiveis: {
        Args: Record<PropertyKey, never>
        Returns: {
          cidade: string
          endereco: string
          estado: string
          nome: string
          quantidade_telas: number
          rede_nome: string
          unidade_id: string
          valor_unitario: number
        }[]
      }
      listar_pontos_contratados: {
        Args: Record<PropertyKey, never>
        Returns: {
          bairro: string
          categoria: string
          cidade: string
          contrato_id: string
          contrato_status: string
          estado: string
          foto_url: string
          logradouro: string
          nome: string
          ponto_id: string
          quantidade_telas: number
          valor_unitario: number
        }[]
      }
      listar_pontos_para_anunciar: {
        Args: Record<PropertyKey, never>
        Returns: {
          bairro: string
          categoria: string
          cidade: string
          descricao: string
          disponibilidade: string
          estado: string
          foto_url: string
          logradouro: string
          nome: string
          periodicidade: string
          ponto_id: string
          quantidade_telas: number
          valor_anuncio: number
        }[]
      }
      listar_repasses_parceiro: {
        Args: Record<PropertyKey, never>
        Returns: {
          anuncios_distintos: number
          competencia: string
          data_liquidacao: string
          data_pagamento: string
          id: string
          modelo_comercial: string
          percentual_aplicado: number
          ponto_nome: string
          status: string
          valor_base: number
          valor_liquido: number
        }[]
      }
      listar_representantes_gerencia: {
        Args: {
          p_busca?: string
          p_empresa_operadora_id?: string
          p_representante_id?: string
          p_status?: string
        }
        Returns: Json
      }
      listar_usuarios_central: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      pausar_anuncio_no_ponto: { Args: { p_anuncio: string }; Returns: Json }
      perfil_atualizar_dados: {
        Args: { p_nome: string; p_telefone?: string }
        Returns: Json
      }
      perfil_atualizar_nome_estabelecimento: {
        Args: { p_nome: string }
        Returns: Json
      }
      perfil_cancelar_troca_email: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      perfil_decidir_troca_email: {
        Args: { p_aprovar: boolean; p_motivo?: string; p_solicitacao: string }
        Returns: Json
      }
      perfil_solicitar_troca_email: {
        Args: { p_novo_email: string }
        Returns: Json
      }
      perfil_troca_email_pendente: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      player_unpair_screen:
        | { Args: { p_device_id: string; p_screen_id: string }; Returns: Json }
        | { Args: { payload: Json }; Returns: Json }
      pode_gerenciar_representantes: {
        Args: { p_permissao: string }
        Returns: boolean
      }
      portal_minha_cota_midias: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      portal_ponto_parceiro: { Args: { p_ponto: string }; Returns: Json }
      portal_pontos_parceiros: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      portal_registrar_primeiro_acesso: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      portal_telas_contratadas: { Args: { p_ponto: string }; Returns: string[] }
      processar_regua_cobranca: {
        Args: { p_empresa_operadora_id?: string }
        Returns: Json
      }
      provisionar_usuario_corporativo: {
        Args: {
          p_cliente_id?: string
          p_dados_extra?: Json
          p_email: string
          p_nome: string
          p_perfil_id: string
          p_telefone: string
          p_uid: string
        }
        Returns: string
      }
      publicar_playlist_cliente: {
        Args: { p_playlist_id: string }
        Returns: Json
      }
      publicar_playlist_no_ponto: {
        Args: { p_playlist_id: string; p_ponto_id: string }
        Returns: Json
      }
      pulse_screen:
        | {
            Args: {
              p_free_space?: string
              p_ram_usage?: string
              p_screen_id: string
              p_status: string
              p_version: string
            }
            Returns: Json
          }
        | {
            Args: {
              p_device_type?: string
              p_free_space?: string
              p_ram_usage?: string
              p_screen_id: string
              p_status: string
              p_version: string
            }
            Returns: Json
          }
        | {
            Args: {
              p_cpu_temp?: string
              p_device_type?: string
              p_free_space?: string
              p_ip_address?: string
              p_ram_usage?: string
              p_screen_id: string
              p_status: string
              p_uptime?: string
              p_version: string
            }
            Returns: Json
          }
        | {
            Args: {
              p_free_space?: string
              p_ram_usage?: string
              p_screen_id: string
              p_status: string
              p_version: string
            }
            Returns: Json
          }
      purge_old_logs: { Args: Record<PropertyKey, never>; Returns: undefined }
      reassinar_cliente_representante: {
        Args: { p_cliente_id: string; p_representante_id?: string }
        Returns: Json
      }
      reativar_anuncio_no_ponto: { Args: { p_anuncio: string }; Returns: Json }
      refresh_daily_stats: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      registrar_tentativa_job: {
        Args: { p_erro?: string; p_job_id: string; p_ok: boolean }
        Returns: Json
      }
      rejeitar_expansao: {
        Args: { p_expansao_id: string; p_motivo: string }
        Returns: Json
      }
      release_screen_device: { Args: { p_screen_id: string }; Returns: boolean }
      report_error: {
        Args: {
          p_error_type: string
          p_hardware_stats?: Json
          p_message: string
          p_screen_id: string
          p_stack_trace: string
        }
        Returns: Json
      }
      rpc_generate_monthly_billing: {
        Args: { p_competencia: string }
        Returns: {
          total_gerados: number
          total_processados: number
        }[]
      }
      rpc_get_public_billing: {
        Args: { p_codigo: string; p_identifier?: string }
        Returns: Json
      }
      selecionar_pontos_prospeccao: {
        Args: { p_cliente_id: string; p_ponto_ids: string[] }
        Returns: Json
      }
      solicitar_expansao: {
        Args: {
          p_contrato_id: string
          p_justificativa?: string
          p_unidade_ids: string[]
        }
        Returns: Json
      }
      solicitar_novo_ponto: {
        Args: { p_justificativa?: string; p_ponto_id: string }
        Returns: string
      }
      solicitar_reset_senha: { Args: { p_email: string }; Returns: boolean }
      studio_acervo_listar: {
        Args: { p_limite?: number; p_segmento?: string }
        Returns: {
          autor: string
          criado_em: string
          dados: Json
          id: string
          nome: string
          promovido_para: string
          segmento: string
          tipo: string
          url: string
          usuario_id: string
          video: string
        }[]
      }
      studio_acervo_promovido: {
        Args: { p_id: string; p_modelo: string }
        Returns: undefined
      }
      studio_acervo_registrar: {
        Args: {
          p_dados: Json
          p_nome: string
          p_segmento: string
          p_tipo: string
          p_url: string
          p_video: string
        }
        Returns: string
      }
      studio_agente_salvar: {
        Args: { p_instrucoes: string; p_slug: string }
        Returns: number
      }
      studio_ai_carteira: {
        Args: { p_cliente: string; p_empresa: string }
        Returns: {
          atualizado_em: string
          cliente_id: string | null
          empresa_operadora_id: string
          id: string
          reservado: number
          saldo: number
          usuario_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "studio_ai_carteiras"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      studio_ai_carteira_de: {
        Args: { p_cliente: string; p_empresa: string; p_usuario: string }
        Returns: {
          atualizado_em: string
          cliente_id: string | null
          empresa_operadora_id: string
          id: string
          reservado: number
          saldo: number
          usuario_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "studio_ai_carteiras"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      studio_ai_comprar_creditos: {
        Args: { p_quantidade: number }
        Returns: Json
      }
      studio_ai_confirmar_compra: { Args: { p_compra: string }; Returns: Json }
      studio_ai_consumir: { Args: { p_job: string }; Returns: undefined }
      studio_ai_creditar_manual: {
        Args: { p_cliente: string; p_motivo: string; p_quantidade: number }
        Returns: undefined
      }
      studio_ai_creditar_pagas: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      studio_ai_escopo: {
        Args: Record<PropertyKey, never>
        Returns: {
          admin: boolean
          cliente: string
          empresa: string
          pode: boolean
        }[]
      }
      studio_ai_estornar: {
        Args: { p_job: string; p_motivo: string }
        Returns: undefined
      }
      studio_ai_meu_saldo: { Args: Record<PropertyKey, never>; Returns: Json }
      studio_ai_mover: {
        Args: {
          p_carteira: string
          p_chave: string
          p_compra: string
          p_job: string
          p_motivo: string
          p_qtd: number
          p_tipo: string
        }
        Returns: boolean
      }
      studio_ai_pode_ver: {
        Args: { p_cliente: string; p_dono: string; p_empresa: string }
        Returns: boolean
      }
      studio_ai_reservar: { Args: { p_job: string }; Returns: boolean }
      studio_ai_salvar_config: { Args: { p_cfg: Json }; Returns: undefined }
      studio_aprovar_plano: { Args: { p_id: string }; Returns: undefined }
      studio_cancelar: { Args: { p_id: string }; Returns: undefined }
      studio_conhecimento_publicar: {
        Args: {
          p_chave: string
          p_cliente?: string
          p_conteudo: Json
          p_escopo: string
          p_motivo: string
          p_producao?: string
          p_tipo: string
        }
        Returns: string
      }
      studio_consumir_cota: {
        Args: {
          p_empresa: string
          p_modalidade: string
          p_neurons?: number
          p_qtd?: number
          p_user: string
        }
        Returns: boolean
      }
      studio_criar_producao: {
        Args: { p_chave: string; p_pedido: Json }
        Returns: string
      }
      studio_decidir_imagem: {
        Args: {
          p_cena: number
          p_decisao: string
          p_id: string
          p_versao: number
        }
        Returns: undefined
      }
      studio_entregar: {
        Args: { p_id: string; p_pasta?: string }
        Returns: Json
      }
      studio_escopo: {
        Args: Record<PropertyKey, never>
        Returns: {
          admin: boolean
          cliente: string
          empresa: string
          pode: boolean
        }[]
      }
      studio_minha: {
        Args: { p_id: string }
        Returns: {
          aprovado_plano_em: string | null
          atualizado_em: string
          briefing: NonNullable<Json>
          cenas: NonNullable<Json>
          cenas_qtd: number
          chave_idempotencia: string
          cliente_id: string | null
          criado_em: string
          custo_neurons: number
          custo_usd: number
          duracao_s: number
          edicao_versao: number
          edicoes: NonNullable<Json>
          empresa_operadora_id: string
          entregue_em: string | null
          erro: string | null
          estado: string
          formato: string
          id: string
          instrucao_ajuste: string | null
          montagem: NonNullable<Json>
          ordem: number[] | null
          plano: Json | null
          plano_versao: number
          processando_ate: string | null
          produtos: NonNullable<Json>
          resultado: NonNullable<Json>
          resultado_asset_id: string | null
          resultado_media_id: string | null
          rotulo: string | null
          tipo: string
          titulo: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "studio_producoes"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      studio_minha_cota: { Args: Record<PropertyKey, never>; Returns: Json }
      studio_modelo_arquivar: { Args: { p_id: string }; Returns: undefined }
      studio_modelo_salvar: {
        Args: { p_dados: Json; p_id: string }
        Returns: string
      }
      studio_mudar_estado: {
        Args: { p_campos?: Json; p_de: string; p_id: string; p_para: string }
        Returns: boolean
      }
      studio_pedir_imagem: {
        Args: { p_cena: number; p_id: string; p_instrucao: string }
        Returns: undefined
      }
      studio_pedir_montagem: { Args: { p_id: string }; Returns: undefined }
      studio_pedir_replanejar: {
        Args: { p_id: string; p_instrucao: string }
        Returns: undefined
      }
      studio_pode_ver: { Args: { p_producao: string }; Returns: boolean }
      studio_preferencia_cliente_alvo: {
        Args: { p_cliente: string }
        Returns: {
          cliente: string
          empresa: string
        }[]
      }
      studio_preferencia_revogar: {
        Args: { p_apagar?: boolean; p_cliente?: string }
        Returns: number
      }
      studio_preferencia_salvar: {
        Args: { p_cliente?: string; p_consentimento: boolean; p_estilo: Json }
        Returns: string
      }
      studio_projeto_apagar: { Args: { p_id: string }; Returns: undefined }
      studio_projeto_salvar: {
        Args: {
          p_dados: Json
          p_formato: string
          p_id: string
          p_miniatura: string
          p_modelo: string
          p_nome: string
        }
        Returns: string
      }
      studio_registrar: {
        Args: { p_acao: string; p_dados: Json; p_producao: string }
        Returns: undefined
      }
      studio_reservar: {
        Args: { p_limite?: number }
        Returns: {
          aprovado_plano_em: string | null
          atualizado_em: string
          briefing: NonNullable<Json>
          cenas: NonNullable<Json>
          cenas_qtd: number
          chave_idempotencia: string
          cliente_id: string | null
          criado_em: string
          custo_neurons: number
          custo_usd: number
          duracao_s: number
          edicao_versao: number
          edicoes: NonNullable<Json>
          empresa_operadora_id: string
          entregue_em: string | null
          erro: string | null
          estado: string
          formato: string
          id: string
          instrucao_ajuste: string | null
          montagem: NonNullable<Json>
          ordem: number[] | null
          plano: Json | null
          plano_versao: number
          processando_ate: string | null
          produtos: NonNullable<Json>
          resultado: NonNullable<Json>
          resultado_asset_id: string | null
          resultado_media_id: string | null
          rotulo: string | null
          tipo: string
          titulo: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "studio_producoes"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      studio_salvar_edicao: {
        Args: { p_edicoes: Json; p_id: string; p_ordem: number[] }
        Returns: number
      }
      studio_tentar_de_novo: { Args: { p_id: string }; Returns: string }
      studio_transicao_valida: {
        Args: { p_de: string; p_para: string }
        Returns: boolean
      }
      submit_campanha_to_review: {
        Args: { p_campanha_id: string; p_tenant_id: string }
        Returns: boolean
      }
      suporte_abrir_chamado: {
        Args: { p_assunto: string; p_categoria: string; p_mensagem: string }
        Returns: Json
      }
      suporte_avisar: {
        Args: {
          p_chamado: string
          p_msg: string
          p_prioridade: string
          p_rota: string
          p_tenant: string
          p_titulo: string
          p_usuario: string
        }
        Returns: undefined
      }
      suporte_avisar_atendentes: {
        Args: {
          p_chamado: string
          p_msg: string
          p_tenant: string
          p_titulo: string
        }
        Returns: undefined
      }
      suporte_eh_atendente: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      suporte_enviar_mensagem: {
        Args: { p_chamado: string; p_mensagem: string }
        Returns: Json
      }
      suporte_resolver: { Args: { p_chamado: string }; Returns: Json }
      suporte_rotulo_categoria: { Args: { p: string }; Returns: string }
      tabloide_catalogo_salvar: {
        Args: {
          p_credito: string
          p_fonte: string
          p_nome: string
          p_nome_norm: string
          p_origem: string
          p_recortada: boolean
          p_recorte_tentado?: boolean
          p_url: string
        }
        Returns: undefined
      }
      tabloide_ia_registrar: { Args: Record<PropertyKey, never>; Returns: Json }
      tabloide_pedir_fotos: {
        Args: { p_nomes: string[]; p_normas: string[] }
        Returns: number
      }
      tabloide_portal: { Args: { p_slug: string }; Returns: Json }
      vincular_pontos_playlist: {
        Args: { p_playlist_id: string; p_ponto_ids: string[] }
        Returns: number
      }
    }
    Enums: {
      app_role: "admin" | "editor" | "viewer"
      approval_status: "pending" | "approved" | "rejected"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "editor", "viewer"],
      approval_status: ["pending", "approved", "rejected"],
    },
  },
} as const
