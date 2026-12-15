export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      anexos: {
        Row: {
          caminho: string;
          categoria: string;
          created_at: string;
          empresa_id: string;
          enviado_por: string | null;
          id: string;
          negocio_id: string;
          nome: string;
          tamanho: number;
          tipo_mime: string | null;
        };
        ComputedFields: never;
        Insert: {
          caminho: string;
          categoria?: string;
          created_at?: string;
          empresa_id: string;
          enviado_por?: string | null;
          id?: string;
          negocio_id: string;
          nome: string;
          tamanho: number;
          tipo_mime?: string | null;
        };
        Update: {
          caminho?: string;
          categoria?: string;
          created_at?: string;
          empresa_id?: string;
          enviado_por?: string | null;
          id?: string;
          negocio_id?: string;
          nome?: string;
          tamanho?: number;
          tipo_mime?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "anexos_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "anexos_enviado_por_fkey";
            columns: ["enviado_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "anexos_negocio_id_fkey";
            columns: ["negocio_id"];
            isOneToOne: false;
            referencedRelation: "negocios";
            referencedColumns: ["id"];
          },
        ];
      };
      atividades: {
        Row: {
          ator_id: string | null;
          contato_id: string | null;
          created_at: string;
          dados: NonNullable<Json>;
          empresa_id: string;
          id: number;
          negocio_id: string | null;
          tipo: string;
        };
        ComputedFields: never;
        Insert: {
          ator_id?: string | null;
          contato_id?: string | null;
          created_at?: string;
          dados?: NonNullable<Json>;
          empresa_id: string;
          id?: never;
          negocio_id?: string | null;
          tipo: string;
        };
        Update: {
          ator_id?: string | null;
          contato_id?: string | null;
          created_at?: string;
          dados?: NonNullable<Json>;
          empresa_id?: string;
          id?: never;
          negocio_id?: string | null;
          tipo?: string;
        };
        Relationships: [
          {
            foreignKeyName: "atividades_contato_id_fkey";
            columns: ["contato_id"];
            isOneToOne: false;
            referencedRelation: "contatos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "atividades_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "atividades_negocio_id_fkey";
            columns: ["negocio_id"];
            isOneToOne: false;
            referencedRelation: "negocios";
            referencedColumns: ["id"];
          },
        ];
      };
      atribuicoes_leads: {
        Row: {
          created_at: string;
          decidido_em: string | null;
          decidido_por: string | null;
          empresa_id: string;
          expira_em: string;
          id: string;
          membro_final_id: string | null;
          membro_sugerido_id: string;
          negocio_id: string;
          status: Database["public"]["Enums"]["status_atribuicao_lead"];
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          decidido_em?: string | null;
          decidido_por?: string | null;
          empresa_id: string;
          expira_em: string;
          id?: string;
          membro_final_id?: string | null;
          membro_sugerido_id: string;
          negocio_id: string;
          status?: Database["public"]["Enums"]["status_atribuicao_lead"];
        };
        Update: {
          created_at?: string;
          decidido_em?: string | null;
          decidido_por?: string | null;
          empresa_id?: string;
          expira_em?: string;
          id?: string;
          membro_final_id?: string | null;
          membro_sugerido_id?: string;
          negocio_id?: string;
          status?: Database["public"]["Enums"]["status_atribuicao_lead"];
        };
        Relationships: [
          {
            foreignKeyName: "atribuicoes_leads_decidido_por_fkey";
            columns: ["decidido_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "atribuicoes_leads_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "atribuicoes_leads_membro_final_id_fkey";
            columns: ["membro_final_id"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "atribuicoes_leads_membro_sugerido_id_fkey";
            columns: ["membro_sugerido_id"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "atribuicoes_leads_negocio_id_fkey";
            columns: ["negocio_id"];
            isOneToOne: false;
            referencedRelation: "negocios";
            referencedColumns: ["id"];
          },
        ];
      };
      avisos_pagamento: {
        Row: {
          comprovante_caminho: string;
          comprovante_nome: string;
          comprovante_tamanho: number;
          comprovante_tipo: string | null;
          confirmacao_id: string | null;
          contrato_id: string;
          data_pagamento: string;
          empresa_id: string;
          encerrado_em: string | null;
          encerrado_por_membro_id: string | null;
          encerrado_por_user_id: string | null;
          id: string;
          informado_em: string;
          informado_por_membro_id: string;
          informado_por_user_id: string;
          motivo_devolucao: string | null;
          negocio_id: string;
          observacao: string | null;
          situacao: string;
        };
        ComputedFields: never;
        Insert: {
          comprovante_caminho: string;
          comprovante_nome: string;
          comprovante_tamanho: number;
          comprovante_tipo?: string | null;
          confirmacao_id?: string | null;
          contrato_id: string;
          data_pagamento: string;
          empresa_id: string;
          encerrado_em?: string | null;
          encerrado_por_membro_id?: string | null;
          encerrado_por_user_id?: string | null;
          id?: string;
          informado_em?: string;
          informado_por_membro_id: string;
          informado_por_user_id: string;
          motivo_devolucao?: string | null;
          negocio_id: string;
          observacao?: string | null;
          situacao?: string;
        };
        Update: {
          comprovante_caminho?: string;
          comprovante_nome?: string;
          comprovante_tamanho?: number;
          comprovante_tipo?: string | null;
          confirmacao_id?: string | null;
          contrato_id?: string;
          data_pagamento?: string;
          empresa_id?: string;
          encerrado_em?: string | null;
          encerrado_por_membro_id?: string | null;
          encerrado_por_user_id?: string | null;
          id?: string;
          informado_em?: string;
          informado_por_membro_id?: string;
          informado_por_user_id?: string;
          motivo_devolucao?: string | null;
          negocio_id?: string;
          observacao?: string | null;
          situacao?: string;
        };
        Relationships: [
          {
            foreignKeyName: "avisos_pagamento_confirmacao_id_fkey";
            columns: ["confirmacao_id"];
            isOneToOne: false;
            referencedRelation: "confirmacoes_pagamento";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "avisos_pagamento_contrato_id_fkey";
            columns: ["contrato_id"];
            isOneToOne: false;
            referencedRelation: "contratos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "avisos_pagamento_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "avisos_pagamento_encerrado_por_membro_id_fkey";
            columns: ["encerrado_por_membro_id"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "avisos_pagamento_informado_por_membro_id_fkey";
            columns: ["informado_por_membro_id"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "avisos_pagamento_negocio_id_fkey";
            columns: ["negocio_id"];
            isOneToOne: false;
            referencedRelation: "negocios";
            referencedColumns: ["id"];
          },
        ];
      };
      calculos_solares: {
        Row: {
          atualizado_por: string | null;
          autoconsumo_fracao: number | null;
          autoconsumo_kwh: number | null;
          consumo_medio_kwh: number;
          conta_com_solar: number | null;
          conta_sem_solar: number | null;
          created_at: string;
          criado_por: string | null;
          custo_fio_b: number | null;
          data_referencia: string | null;
          disponibilidade_kwh: number;
          distribuidora: string | null;
          economia_25_anos: number | null;
          economia_mensal: number | null;
          economia_primeiro_ano: number | null;
          empresa_id: string;
          enquadramento: string | null;
          estado_financeiro: string;
          financeiro_desatualizado_em: string | null;
          financeiro_desatualizado_motivo: string | null;
          fio_b_base_tributaria: string | null;
          fio_b_rs_mwh: number | null;
          fio_b_vigencia_fim: string | null;
          fio_b_vigencia_inicio: string | null;
          geracao_estimada_kwh_mes: number;
          icms: number | null;
          id: string;
          iluminacao_publica: number | null;
          kit_id: string | null;
          kit_nome: string;
          kit_potencia_kwp: number;
          kit_preco: number;
          kwh_compensado: number | null;
          kwh_faturado: number | null;
          kwh_nao_compensado: number | null;
          metodo_calculo: string | null;
          negocio_id: string;
          observacoes: string | null;
          payback_meses: number | null;
          payback_motivo: string | null;
          pendencias: Json | null;
          percentual_fio_b: number;
          percentual_legal_fio_b: number | null;
          pis_cofins: number | null;
          preco_inversor: number | null;
          produtividade_kwh_kwp_mes: number;
          projecao: Json | null;
          ressalvas: string[] | null;
          saldo_25_anos: number | null;
          tarifa_base_tributaria: string | null;
          tarifa_gd_id: string | null;
          tarifa_kwh: number;
          tarifa_origem: string | null;
          tipo_ligacao: Database["public"]["Enums"]["tipo_ligacao"];
          updated_at: string;
          valor_fatura_medio: number | null;
        };
        ComputedFields: never;
        Insert: {
          atualizado_por?: string | null;
          autoconsumo_fracao?: number | null;
          autoconsumo_kwh?: number | null;
          consumo_medio_kwh: number;
          conta_com_solar?: number | null;
          conta_sem_solar?: number | null;
          created_at?: string;
          criado_por?: string | null;
          custo_fio_b?: number | null;
          data_referencia?: string | null;
          disponibilidade_kwh: number;
          distribuidora?: string | null;
          economia_25_anos?: number | null;
          economia_mensal?: number | null;
          economia_primeiro_ano?: number | null;
          empresa_id: string;
          enquadramento?: string | null;
          estado_financeiro?: string;
          financeiro_desatualizado_em?: string | null;
          financeiro_desatualizado_motivo?: string | null;
          fio_b_base_tributaria?: string | null;
          fio_b_rs_mwh?: number | null;
          fio_b_vigencia_fim?: string | null;
          fio_b_vigencia_inicio?: string | null;
          geracao_estimada_kwh_mes: number;
          icms?: number | null;
          id?: string;
          iluminacao_publica?: number | null;
          kit_id?: string | null;
          kit_nome: string;
          kit_potencia_kwp: number;
          kit_preco: number;
          kwh_compensado?: number | null;
          kwh_faturado?: number | null;
          kwh_nao_compensado?: number | null;
          metodo_calculo?: string | null;
          negocio_id: string;
          observacoes?: string | null;
          payback_meses?: number | null;
          payback_motivo?: string | null;
          pendencias?: Json | null;
          percentual_fio_b: number;
          percentual_legal_fio_b?: number | null;
          pis_cofins?: number | null;
          preco_inversor?: number | null;
          produtividade_kwh_kwp_mes: number;
          projecao?: Json | null;
          ressalvas?: string[] | null;
          saldo_25_anos?: number | null;
          tarifa_base_tributaria?: string | null;
          tarifa_gd_id?: string | null;
          tarifa_kwh: number;
          tarifa_origem?: string | null;
          tipo_ligacao?: Database["public"]["Enums"]["tipo_ligacao"];
          updated_at?: string;
          valor_fatura_medio?: number | null;
        };
        Update: {
          atualizado_por?: string | null;
          autoconsumo_fracao?: number | null;
          autoconsumo_kwh?: number | null;
          consumo_medio_kwh?: number;
          conta_com_solar?: number | null;
          conta_sem_solar?: number | null;
          created_at?: string;
          criado_por?: string | null;
          custo_fio_b?: number | null;
          data_referencia?: string | null;
          disponibilidade_kwh?: number;
          distribuidora?: string | null;
          economia_25_anos?: number | null;
          economia_mensal?: number | null;
          economia_primeiro_ano?: number | null;
          empresa_id?: string;
          enquadramento?: string | null;
          estado_financeiro?: string;
          financeiro_desatualizado_em?: string | null;
          financeiro_desatualizado_motivo?: string | null;
          fio_b_base_tributaria?: string | null;
          fio_b_rs_mwh?: number | null;
          fio_b_vigencia_fim?: string | null;
          fio_b_vigencia_inicio?: string | null;
          geracao_estimada_kwh_mes?: number;
          icms?: number | null;
          id?: string;
          iluminacao_publica?: number | null;
          kit_id?: string | null;
          kit_nome?: string;
          kit_potencia_kwp?: number;
          kit_preco?: number;
          kwh_compensado?: number | null;
          kwh_faturado?: number | null;
          kwh_nao_compensado?: number | null;
          metodo_calculo?: string | null;
          negocio_id?: string;
          observacoes?: string | null;
          payback_meses?: number | null;
          payback_motivo?: string | null;
          pendencias?: Json | null;
          percentual_fio_b?: number;
          percentual_legal_fio_b?: number | null;
          pis_cofins?: number | null;
          preco_inversor?: number | null;
          produtividade_kwh_kwp_mes?: number;
          projecao?: Json | null;
          ressalvas?: string[] | null;
          saldo_25_anos?: number | null;
          tarifa_base_tributaria?: string | null;
          tarifa_gd_id?: string | null;
          tarifa_kwh?: number;
          tarifa_origem?: string | null;
          tipo_ligacao?: Database["public"]["Enums"]["tipo_ligacao"];
          updated_at?: string;
          valor_fatura_medio?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "calculos_solares_atualizado_por_fkey";
            columns: ["atualizado_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "calculos_solares_criado_por_fkey";
            columns: ["criado_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "calculos_solares_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "calculos_solares_kit_id_fkey";
            columns: ["kit_id"];
            isOneToOne: false;
            referencedRelation: "kits_solares";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "calculos_solares_negocio_id_fkey";
            columns: ["negocio_id"];
            isOneToOne: true;
            referencedRelation: "negocios";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "calculos_solares_tarifa_gd_id_fkey";
            columns: ["tarifa_gd_id"];
            isOneToOne: false;
            referencedRelation: "tarifas_gd_aneel";
            referencedColumns: ["id"];
          },
        ];
      };
      calculos_solares_historico: {
        Row: {
          arquivado_em: string;
          arquivado_por: string | null;
          arquivado_por_papel: string | null;
          calculo_id: string;
          empresa_id: string;
          id: string;
          linha: NonNullable<Json>;
          motivo: string;
          negocio_id: string;
        };
        ComputedFields: never;
        Insert: {
          arquivado_em?: string;
          arquivado_por?: string | null;
          arquivado_por_papel?: string | null;
          calculo_id: string;
          empresa_id: string;
          id?: string;
          linha: NonNullable<Json>;
          motivo: string;
          negocio_id: string;
        };
        Update: {
          arquivado_em?: string;
          arquivado_por?: string | null;
          arquivado_por_papel?: string | null;
          calculo_id?: string;
          empresa_id?: string;
          id?: string;
          linha?: NonNullable<Json>;
          motivo?: string;
          negocio_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "calculos_solares_historico_arquivado_por_fkey";
            columns: ["arquivado_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "calculos_solares_historico_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "calculos_solares_historico_negocio_id_fkey";
            columns: ["negocio_id"];
            isOneToOne: false;
            referencedRelation: "negocios";
            referencedColumns: ["id"];
          },
        ];
      };
      captura_envios: {
        Row: {
          created_at: string;
          empresa_id: string;
          formulario_id: string;
          id: number;
          origem: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          empresa_id: string;
          formulario_id: string;
          id?: never;
          origem: string;
        };
        Update: {
          created_at?: string;
          empresa_id?: string;
          formulario_id?: string;
          id?: never;
          origem?: string;
        };
        Relationships: [
          {
            foreignKeyName: "captura_envios_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "captura_envios_formulario_id_fkey";
            columns: ["formulario_id"];
            isOneToOne: false;
            referencedRelation: "formularios";
            referencedColumns: ["id"];
          },
        ];
      };
      comissoes_calculadas: {
        Row: {
          calculado_por: string | null;
          created_at: string;
          empresa_id: string;
          faixa_aplicada: Json | null;
          faixas_congeladas: Json | null;
          fechada_em: string | null;
          fechado_por: string | null;
          id: string;
          membro_id: string;
          meta_ote_congelada: number | null;
          plano_id: string | null;
          referencia: string;
          resultado_apurado: number;
          salario_base: number;
          status: Database["public"]["Enums"]["status_comissao"];
          tipo_calculo_congelado: Database["public"]["Enums"]["tipo_calculo_comissao"] | null;
          valor_comissao: number;
          valor_total: number;
        };
        ComputedFields: never;
        Insert: {
          calculado_por?: string | null;
          created_at?: string;
          empresa_id: string;
          faixa_aplicada?: Json | null;
          faixas_congeladas?: Json | null;
          fechada_em?: string | null;
          fechado_por?: string | null;
          id?: string;
          membro_id: string;
          meta_ote_congelada?: number | null;
          plano_id?: string | null;
          referencia: string;
          resultado_apurado?: number;
          salario_base?: number;
          status?: Database["public"]["Enums"]["status_comissao"];
          tipo_calculo_congelado?: Database["public"]["Enums"]["tipo_calculo_comissao"] | null;
          valor_comissao?: number;
          valor_total?: number;
        };
        Update: {
          calculado_por?: string | null;
          created_at?: string;
          empresa_id?: string;
          faixa_aplicada?: Json | null;
          faixas_congeladas?: Json | null;
          fechada_em?: string | null;
          fechado_por?: string | null;
          id?: string;
          membro_id?: string;
          meta_ote_congelada?: number | null;
          plano_id?: string | null;
          referencia?: string;
          resultado_apurado?: number;
          salario_base?: number;
          status?: Database["public"]["Enums"]["status_comissao"];
          tipo_calculo_congelado?: Database["public"]["Enums"]["tipo_calculo_comissao"] | null;
          valor_comissao?: number;
          valor_total?: number;
        };
        Relationships: [
          {
            foreignKeyName: "comissoes_calculadas_calculado_por_fkey";
            columns: ["calculado_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "comissoes_calculadas_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "comissoes_calculadas_fechado_por_fkey";
            columns: ["fechado_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "comissoes_calculadas_membro_id_fkey";
            columns: ["membro_id"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "comissoes_calculadas_plano_id_fkey";
            columns: ["plano_id"];
            isOneToOne: false;
            referencedRelation: "planos_comissao";
            referencedColumns: ["id"];
          },
        ];
      };
      compras_arquivos: {
        Row: {
          caminho: string;
          created_at: string;
          descricao: string | null;
          documento: string | null;
          empresa_id: string;
          enviado_por: string | null;
          fornecedor: string | null;
          id: string;
          nome: string;
          obra_id: string;
          pedido_id: string | null;
          tipo: string;
        };
        ComputedFields: never;
        Insert: {
          caminho: string;
          created_at?: string;
          descricao?: string | null;
          documento?: string | null;
          empresa_id: string;
          enviado_por?: string | null;
          fornecedor?: string | null;
          id?: string;
          nome: string;
          obra_id: string;
          pedido_id?: string | null;
          tipo: string;
        };
        Update: {
          caminho?: string;
          created_at?: string;
          descricao?: string | null;
          documento?: string | null;
          empresa_id?: string;
          enviado_por?: string | null;
          fornecedor?: string | null;
          id?: string;
          nome?: string;
          obra_id?: string;
          pedido_id?: string | null;
          tipo?: string;
        };
        Relationships: [
          {
            foreignKeyName: "compras_arquivos_empresa_id_obra_id_fkey";
            columns: ["empresa_id", "obra_id"];
            isOneToOne: false;
            referencedRelation: "obras";
            referencedColumns: ["empresa_id", "id"];
          },
          {
            foreignKeyName: "compras_arquivos_empresa_id_pedido_id_fkey";
            columns: ["empresa_id", "pedido_id"];
            isOneToOne: false;
            referencedRelation: "compras_pedidos";
            referencedColumns: ["empresa_id", "id"];
          },
        ];
      };
      compras_mapas_colunas: {
        Row: {
          empresa_id: string;
          fornecedor_chave: string;
          mapa: NonNullable<Json>;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          empresa_id: string;
          fornecedor_chave: string;
          mapa: NonNullable<Json>;
          updated_at?: string;
        };
        Update: {
          empresa_id?: string;
          fornecedor_chave?: string;
          mapa?: NonNullable<Json>;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "compras_mapas_colunas_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      compras_margens: {
        Row: {
          atualizado_por: string | null;
          categoria: string;
          empresa_id: string;
          margem: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          atualizado_por?: string | null;
          categoria: string;
          empresa_id: string;
          margem: number;
          updated_at?: string;
        };
        Update: {
          atualizado_por?: string | null;
          categoria?: string;
          empresa_id?: string;
          margem?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "compras_margens_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      compras_materiais: {
        Row: {
          categoria: string;
          created_at: string;
          criado_por: string | null;
          empresa_id: string;
          id: string;
          nome: string;
          potencia_w: number | null;
          unidade: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          categoria?: string;
          created_at?: string;
          criado_por?: string | null;
          empresa_id: string;
          id?: string;
          nome: string;
          potencia_w?: number | null;
          unidade?: string;
          updated_at?: string;
        };
        Update: {
          categoria?: string;
          created_at?: string;
          criado_por?: string | null;
          empresa_id?: string;
          id?: string;
          nome?: string;
          potencia_w?: number | null;
          unidade?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "compras_materiais_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      compras_orcamentos: {
        Row: {
          arquivo_id: string;
          cobertura: string;
          condicao_pagamento: string | null;
          created_at: string;
          criado_por: string | null;
          descartado_em: string | null;
          descartado_por: string | null;
          empresa_id: string;
          entrega_prevista: string;
          fornecedor: string;
          frete: number;
          frete_modalidade: string;
          id: string;
          itens_descricao: string | null;
          motivo_descarte: string | null;
          obra_id: string;
          observacao: string | null;
          pedido_id: string | null;
          updated_at: string;
          valido_ate: string;
          valor_total: number;
        };
        ComputedFields: never;
        Insert: {
          arquivo_id: string;
          cobertura: string;
          condicao_pagamento?: string | null;
          created_at?: string;
          criado_por?: string | null;
          descartado_em?: string | null;
          descartado_por?: string | null;
          empresa_id: string;
          entrega_prevista: string;
          fornecedor: string;
          frete?: number;
          frete_modalidade?: string;
          id?: string;
          itens_descricao?: string | null;
          motivo_descarte?: string | null;
          obra_id: string;
          observacao?: string | null;
          pedido_id?: string | null;
          updated_at?: string;
          valido_ate: string;
          valor_total: number;
        };
        Update: {
          arquivo_id?: string;
          cobertura?: string;
          condicao_pagamento?: string | null;
          created_at?: string;
          criado_por?: string | null;
          descartado_em?: string | null;
          descartado_por?: string | null;
          empresa_id?: string;
          entrega_prevista?: string;
          fornecedor?: string;
          frete?: number;
          frete_modalidade?: string;
          id?: string;
          itens_descricao?: string | null;
          motivo_descarte?: string | null;
          obra_id?: string;
          observacao?: string | null;
          pedido_id?: string | null;
          updated_at?: string;
          valido_ate?: string;
          valor_total?: number;
        };
        Relationships: [
          {
            foreignKeyName: "compras_orcamentos_empresa_id_arquivo_id_fkey";
            columns: ["empresa_id", "arquivo_id"];
            isOneToOne: false;
            referencedRelation: "compras_arquivos";
            referencedColumns: ["empresa_id", "id"];
          },
          {
            foreignKeyName: "compras_orcamentos_empresa_id_obra_id_fkey";
            columns: ["empresa_id", "obra_id"];
            isOneToOne: false;
            referencedRelation: "obras";
            referencedColumns: ["empresa_id", "id"];
          },
          {
            foreignKeyName: "compras_orcamentos_empresa_id_pedido_id_fkey";
            columns: ["empresa_id", "pedido_id"];
            isOneToOne: false;
            referencedRelation: "compras_pedidos";
            referencedColumns: ["empresa_id", "id"];
          },
        ];
      };
      compras_pedido_itens: {
        Row: {
          created_at: string;
          descricao: string;
          empresa_id: string;
          id: string;
          kit_indice: number | null;
          obra_id: string;
          ordem: number;
          pedido_id: string;
          quantidade: number;
          quantidade_recebida: number;
          unidade: string;
          valor_unitario: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          descricao: string;
          empresa_id: string;
          id?: string;
          kit_indice?: number | null;
          obra_id: string;
          ordem?: number;
          pedido_id: string;
          quantidade: number;
          quantidade_recebida?: number;
          unidade?: string;
          valor_unitario: number;
        };
        Update: {
          created_at?: string;
          descricao?: string;
          empresa_id?: string;
          id?: string;
          kit_indice?: number | null;
          obra_id?: string;
          ordem?: number;
          pedido_id?: string;
          quantidade?: number;
          quantidade_recebida?: number;
          unidade?: string;
          valor_unitario?: number;
        };
        Relationships: [
          {
            foreignKeyName: "compras_pedido_itens_empresa_id_obra_id_fkey";
            columns: ["empresa_id", "obra_id"];
            isOneToOne: false;
            referencedRelation: "obras";
            referencedColumns: ["empresa_id", "id"];
          },
          {
            foreignKeyName: "compras_pedido_itens_empresa_id_pedido_id_fkey";
            columns: ["empresa_id", "pedido_id"];
            isOneToOne: false;
            referencedRelation: "compras_pedidos";
            referencedColumns: ["empresa_id", "id"];
          },
        ];
      };
      compras_pedidos: {
        Row: {
          cancelado_em: string | null;
          cancelado_por: string | null;
          categoria: string;
          conta_id: string | null;
          created_at: string;
          criado_por: string | null;
          empresa_id: string;
          entrega_endereco: string | null;
          entrega_prevista: string;
          entrega_recebe: string | null;
          entrega_telefone: string | null;
          faturar_para: string;
          fornecedor: string;
          frete: number;
          frete_modalidade: string;
          id: string;
          motivo_cancelamento: string | null;
          nf_numero: string | null;
          nf_registrada_em: string | null;
          nf_registrada_por: string | null;
          nf_valor: number | null;
          numero: number;
          numero_fornecedor: string | null;
          obra_id: string;
          observacao: string | null;
          updated_at: string;
          valor_total: number;
          vencimento: string;
        };
        ComputedFields: never;
        Insert: {
          cancelado_em?: string | null;
          cancelado_por?: string | null;
          categoria: string;
          conta_id?: string | null;
          created_at?: string;
          criado_por?: string | null;
          empresa_id: string;
          entrega_endereco?: string | null;
          entrega_prevista: string;
          entrega_recebe?: string | null;
          entrega_telefone?: string | null;
          faturar_para?: string;
          fornecedor: string;
          frete?: number;
          frete_modalidade?: string;
          id?: string;
          motivo_cancelamento?: string | null;
          nf_numero?: string | null;
          nf_registrada_em?: string | null;
          nf_registrada_por?: string | null;
          nf_valor?: number | null;
          numero: number;
          numero_fornecedor?: string | null;
          obra_id: string;
          observacao?: string | null;
          updated_at?: string;
          valor_total: number;
          vencimento: string;
        };
        Update: {
          cancelado_em?: string | null;
          cancelado_por?: string | null;
          categoria?: string;
          conta_id?: string | null;
          created_at?: string;
          criado_por?: string | null;
          empresa_id?: string;
          entrega_endereco?: string | null;
          entrega_prevista?: string;
          entrega_recebe?: string | null;
          entrega_telefone?: string | null;
          faturar_para?: string;
          fornecedor?: string;
          frete?: number;
          frete_modalidade?: string;
          id?: string;
          motivo_cancelamento?: string | null;
          nf_numero?: string | null;
          nf_registrada_em?: string | null;
          nf_registrada_por?: string | null;
          nf_valor?: number | null;
          numero?: number;
          numero_fornecedor?: string | null;
          obra_id?: string;
          observacao?: string | null;
          updated_at?: string;
          valor_total?: number;
          vencimento?: string;
        };
        Relationships: [
          {
            foreignKeyName: "compras_pedidos_conta_id_fkey";
            columns: ["conta_id"];
            isOneToOne: true;
            referencedRelation: "obra_contas_pagar";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "compras_pedidos_empresa_id_obra_id_fkey";
            columns: ["empresa_id", "obra_id"];
            isOneToOne: false;
            referencedRelation: "obras";
            referencedColumns: ["empresa_id", "id"];
          },
        ];
      };
      compras_precos: {
        Row: {
          codigo_fornecedor: string | null;
          created_at: string;
          data_preco: string;
          descricao_fornecedor: string | null;
          empresa_id: string;
          fornecedor: string;
          fornecedor_chave: string | null;
          id: string;
          lancado_por: string | null;
          material_id: string;
          preco: number;
          tabela_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          codigo_fornecedor?: string | null;
          created_at?: string;
          data_preco: string;
          descricao_fornecedor?: string | null;
          empresa_id: string;
          fornecedor: string;
          fornecedor_chave?: never;
          id?: string;
          lancado_por?: string | null;
          material_id: string;
          preco: number;
          tabela_id?: string | null;
        };
        Update: {
          codigo_fornecedor?: string | null;
          created_at?: string;
          data_preco?: string;
          descricao_fornecedor?: string | null;
          empresa_id?: string;
          fornecedor?: string;
          fornecedor_chave?: never;
          id?: string;
          lancado_por?: string | null;
          material_id?: string;
          preco?: number;
          tabela_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "compras_precos_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "compras_precos_empresa_id_material_id_fkey";
            columns: ["empresa_id", "material_id"];
            isOneToOne: false;
            referencedRelation: "compras_materiais";
            referencedColumns: ["empresa_id", "id"];
          },
          {
            foreignKeyName: "compras_precos_empresa_id_tabela_id_fkey";
            columns: ["empresa_id", "tabela_id"];
            isOneToOne: false;
            referencedRelation: "compras_tabelas_preco";
            referencedColumns: ["empresa_id", "id"];
          },
        ];
      };
      compras_tabelas_preco: {
        Row: {
          baixaram: number;
          caminho: string;
          created_at: string;
          data_tabela: string;
          empresa_id: string;
          enviado_por: string | null;
          fornecedor: string;
          fornecedor_chave: string | null;
          id: string;
          ignoradas: number;
          iguais: number;
          linhas_lidas: number;
          nome_arquivo: string;
          novos: number;
          subiram: number;
          valido_ate: string | null;
        };
        ComputedFields: never;
        Insert: {
          baixaram?: number;
          caminho: string;
          created_at?: string;
          data_tabela: string;
          empresa_id: string;
          enviado_por?: string | null;
          fornecedor: string;
          fornecedor_chave?: never;
          id?: string;
          ignoradas?: number;
          iguais?: number;
          linhas_lidas: number;
          nome_arquivo: string;
          novos?: number;
          subiram?: number;
          valido_ate?: string | null;
        };
        Update: {
          baixaram?: number;
          caminho?: string;
          created_at?: string;
          data_tabela?: string;
          empresa_id?: string;
          enviado_por?: string | null;
          fornecedor?: string;
          fornecedor_chave?: never;
          id?: string;
          ignoradas?: number;
          iguais?: number;
          linhas_lidas?: number;
          nome_arquivo?: string;
          novos?: number;
          subiram?: number;
          valido_ate?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "compras_tabelas_preco_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      concessionaria_canais: {
        Row: {
          ativo: boolean;
          concessionaria_id: string;
          created_at: string;
          empresa_id: string;
          id: string;
          nome: string;
          ordem: number;
          tensoes: string[];
          tipos: string[];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          ativo?: boolean;
          concessionaria_id: string;
          created_at?: string;
          empresa_id: string;
          id?: string;
          nome: string;
          ordem?: number;
          tensoes?: string[];
          tipos?: string[];
          updated_at?: string;
        };
        Update: {
          ativo?: boolean;
          concessionaria_id?: string;
          created_at?: string;
          empresa_id?: string;
          id?: string;
          nome?: string;
          ordem?: number;
          tensoes?: string[];
          tipos?: string[];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "concessionaria_canais_empresa_id_concessionaria_id_fkey";
            columns: ["empresa_id", "concessionaria_id"];
            isOneToOne: false;
            referencedRelation: "concessionarias";
            referencedColumns: ["empresa_id", "id"];
          },
          {
            foreignKeyName: "concessionaria_canais_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      concessionaria_prazos: {
        Row: {
          chave: string;
          concessionaria_id: string;
          contagem: string;
          dias_uteis: number | null;
          empresa_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          chave: string;
          concessionaria_id: string;
          contagem?: string;
          dias_uteis?: number | null;
          empresa_id: string;
          updated_at?: string;
        };
        Update: {
          chave?: string;
          concessionaria_id?: string;
          contagem?: string;
          dias_uteis?: number | null;
          empresa_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "concessionaria_prazos_empresa_id_concessionaria_id_fkey";
            columns: ["empresa_id", "concessionaria_id"];
            isOneToOne: false;
            referencedRelation: "concessionarias";
            referencedColumns: ["empresa_id", "id"];
          },
          {
            foreignKeyName: "concessionaria_prazos_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      concessionarias: {
        Row: {
          created_at: string;
          distribuidora: string;
          empresa_id: string;
          id: string;
          nome: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          distribuidora: string;
          empresa_id: string;
          id?: string;
          nome: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          distribuidora?: string;
          empresa_id?: string;
          id?: string;
          nome?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "concessionarias_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      condicoes_pagamento_preferencias: {
        Row: {
          atualizado_por: string | null;
          cartao_taxa_mensal: number | null;
          created_at: string;
          desconto_max_gestor: number;
          desconto_max_vendedor: number;
          empresa_id: string;
          id: string;
          personalizado_ativo: boolean;
          updated_at: string;
          valor_negocio_avista: string;
          valor_negocio_financiamento: string;
          valor_negocio_parcelado: string;
          valor_negocio_personalizado: string;
        };
        ComputedFields: never;
        Insert: {
          atualizado_por?: string | null;
          cartao_taxa_mensal?: number | null;
          created_at?: string;
          desconto_max_gestor?: number;
          desconto_max_vendedor?: number;
          empresa_id: string;
          id?: string;
          personalizado_ativo?: boolean;
          updated_at?: string;
          valor_negocio_avista?: string;
          valor_negocio_financiamento?: string;
          valor_negocio_parcelado?: string;
          valor_negocio_personalizado?: string;
        };
        Update: {
          atualizado_por?: string | null;
          cartao_taxa_mensal?: number | null;
          created_at?: string;
          desconto_max_gestor?: number;
          desconto_max_vendedor?: number;
          empresa_id?: string;
          id?: string;
          personalizado_ativo?: boolean;
          updated_at?: string;
          valor_negocio_avista?: string;
          valor_negocio_financiamento?: string;
          valor_negocio_parcelado?: string;
          valor_negocio_personalizado?: string;
        };
        Relationships: [
          {
            foreignKeyName: "condicoes_pagamento_preferencias_atualizado_por_fkey";
            columns: ["atualizado_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "condicoes_pagamento_preferencias_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: true;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      confirmacoes_pagamento: {
        Row: {
          beneficiario_membro_id: string;
          beneficiario_user_id: string;
          confirmado_em: string;
          confirmado_por_membro_id: string;
          confirmado_por_user_id: string;
          contrato_id: string;
          empresa_id: string;
          estornado_em: string | null;
          estornado_por_membro_id: string | null;
          estornado_por_user_id: string | null;
          evento_confirmacao_id: number;
          evento_estorno_id: number | null;
          id: string;
          motivo_estorno: string | null;
          negocio_id: string;
        };
        ComputedFields: never;
        Insert: {
          beneficiario_membro_id: string;
          beneficiario_user_id: string;
          confirmado_em?: string;
          confirmado_por_membro_id: string;
          confirmado_por_user_id: string;
          contrato_id: string;
          empresa_id: string;
          estornado_em?: string | null;
          estornado_por_membro_id?: string | null;
          estornado_por_user_id?: string | null;
          evento_confirmacao_id: number;
          evento_estorno_id?: number | null;
          id?: string;
          motivo_estorno?: string | null;
          negocio_id: string;
        };
        Update: {
          beneficiario_membro_id?: string;
          beneficiario_user_id?: string;
          confirmado_em?: string;
          confirmado_por_membro_id?: string;
          confirmado_por_user_id?: string;
          contrato_id?: string;
          empresa_id?: string;
          estornado_em?: string | null;
          estornado_por_membro_id?: string | null;
          estornado_por_user_id?: string | null;
          evento_confirmacao_id?: number;
          evento_estorno_id?: number | null;
          id?: string;
          motivo_estorno?: string | null;
          negocio_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "confirmacoes_pagamento_beneficiario_membro_id_fkey";
            columns: ["beneficiario_membro_id"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "confirmacoes_pagamento_confirmado_por_membro_id_fkey";
            columns: ["confirmado_por_membro_id"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "confirmacoes_pagamento_contrato_id_fkey";
            columns: ["contrato_id"];
            isOneToOne: false;
            referencedRelation: "contratos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "confirmacoes_pagamento_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "confirmacoes_pagamento_estornado_por_membro_id_fkey";
            columns: ["estornado_por_membro_id"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "confirmacoes_pagamento_evento_confirmacao_id_fkey";
            columns: ["evento_confirmacao_id"];
            isOneToOne: false;
            referencedRelation: "eventos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "confirmacoes_pagamento_evento_estorno_id_fkey";
            columns: ["evento_estorno_id"];
            isOneToOne: false;
            referencedRelation: "eventos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "confirmacoes_pagamento_negocio_id_fkey";
            columns: ["negocio_id"];
            isOneToOne: false;
            referencedRelation: "negocios";
            referencedColumns: ["id"];
          },
        ];
      };
      conquistas: {
        Row: {
          ativa: boolean;
          ativa_desde: string;
          created_at: string;
          criterio: NonNullable<Json>;
          descricao: string;
          empresa_id: string;
          icone: string;
          id: string;
          nome: string;
          perfil_aplicavel: Database["public"]["Enums"]["perfil_gamificacao"] | null;
          updated_at: string;
          xp_bonus: number;
        };
        ComputedFields: never;
        Insert: {
          ativa?: boolean;
          ativa_desde?: string;
          created_at?: string;
          criterio: NonNullable<Json>;
          descricao?: string;
          empresa_id: string;
          icone?: string;
          id?: string;
          nome: string;
          perfil_aplicavel?: Database["public"]["Enums"]["perfil_gamificacao"] | null;
          updated_at?: string;
          xp_bonus?: number;
        };
        Update: {
          ativa?: boolean;
          ativa_desde?: string;
          created_at?: string;
          criterio?: NonNullable<Json>;
          descricao?: string;
          empresa_id?: string;
          icone?: string;
          id?: string;
          nome?: string;
          perfil_aplicavel?: Database["public"]["Enums"]["perfil_gamificacao"] | null;
          updated_at?: string;
          xp_bonus?: number;
        };
        Relationships: [
          {
            foreignKeyName: "conquistas_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      conquistas_desbloqueadas: {
        Row: {
          conquista_id: string;
          desbloqueada_em: string;
          empresa_id: string;
          id: string;
          membro_id: string;
        };
        ComputedFields: never;
        Insert: {
          conquista_id: string;
          desbloqueada_em?: string;
          empresa_id: string;
          id?: string;
          membro_id: string;
        };
        Update: {
          conquista_id?: string;
          desbloqueada_em?: string;
          empresa_id?: string;
          id?: string;
          membro_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "conquistas_desbloqueadas_conquista_id_fkey";
            columns: ["conquista_id"];
            isOneToOne: false;
            referencedRelation: "conquistas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "conquistas_desbloqueadas_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "conquistas_desbloqueadas_membro_id_fkey";
            columns: ["membro_id"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
        ];
      };
      contatos: {
        Row: {
          bairro: string | null;
          cep: string | null;
          cidade: string | null;
          complemento: string | null;
          created_at: string;
          criado_por: string | null;
          data_nascimento: string | null;
          documento: string | null;
          email: string | null;
          empresa_id: string;
          endereco: string | null;
          id: string;
          inscricao_estadual: string | null;
          logradouro: string | null;
          nome: string;
          numero: string | null;
          rg: string | null;
          telefone: string | null;
          telefone_digitos: string | null;
          telefone2: string | null;
          tipo: Database["public"]["Enums"]["tipo_pessoa"];
          uf: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          bairro?: string | null;
          cep?: string | null;
          cidade?: string | null;
          complemento?: string | null;
          created_at?: string;
          criado_por?: string | null;
          data_nascimento?: string | null;
          documento?: string | null;
          email?: string | null;
          empresa_id: string;
          endereco?: string | null;
          id?: string;
          inscricao_estadual?: string | null;
          logradouro?: string | null;
          nome: string;
          numero?: string | null;
          rg?: string | null;
          telefone?: string | null;
          telefone_digitos?: never;
          telefone2?: string | null;
          tipo?: Database["public"]["Enums"]["tipo_pessoa"];
          uf?: string | null;
          updated_at?: string;
        };
        Update: {
          bairro?: string | null;
          cep?: string | null;
          cidade?: string | null;
          complemento?: string | null;
          created_at?: string;
          criado_por?: string | null;
          data_nascimento?: string | null;
          documento?: string | null;
          email?: string | null;
          empresa_id?: string;
          endereco?: string | null;
          id?: string;
          inscricao_estadual?: string | null;
          logradouro?: string | null;
          nome?: string;
          numero?: string | null;
          rg?: string | null;
          telefone?: string | null;
          telefone_digitos?: never;
          telefone2?: string | null;
          tipo?: Database["public"]["Enums"]["tipo_pessoa"];
          uf?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "contatos_criado_por_fkey";
            columns: ["criado_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contatos_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      contratos: {
        Row: {
          atualizado_por: string | null;
          condicao_pagamento: Json | null;
          condicao_registrada_em: string | null;
          condicao_registrada_por: string | null;
          conteudo: string;
          created_at: string;
          criado_por: string | null;
          empresa_id: string;
          id: string;
          negocio_id: string;
          perfil_assinatura: Database["public"]["Enums"]["perfil_gamificacao"] | null;
          responsavel_assinatura_id: string | null;
          status: Database["public"]["Enums"]["status_contrato"];
          texto_editado_em: string | null;
          texto_editado_por: string | null;
          token: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          atualizado_por?: string | null;
          condicao_pagamento?: Json | null;
          condicao_registrada_em?: string | null;
          condicao_registrada_por?: string | null;
          conteudo: string;
          created_at?: string;
          criado_por?: string | null;
          empresa_id: string;
          id?: string;
          negocio_id: string;
          perfil_assinatura?: Database["public"]["Enums"]["perfil_gamificacao"] | null;
          responsavel_assinatura_id?: string | null;
          status?: Database["public"]["Enums"]["status_contrato"];
          texto_editado_em?: string | null;
          texto_editado_por?: string | null;
          token?: string;
          updated_at?: string;
        };
        Update: {
          atualizado_por?: string | null;
          condicao_pagamento?: Json | null;
          condicao_registrada_em?: string | null;
          condicao_registrada_por?: string | null;
          conteudo?: string;
          created_at?: string;
          criado_por?: string | null;
          empresa_id?: string;
          id?: string;
          negocio_id?: string;
          perfil_assinatura?: Database["public"]["Enums"]["perfil_gamificacao"] | null;
          responsavel_assinatura_id?: string | null;
          status?: Database["public"]["Enums"]["status_contrato"];
          texto_editado_em?: string | null;
          texto_editado_por?: string | null;
          token?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "contratos_atualizado_por_fkey";
            columns: ["atualizado_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contratos_condicao_registrada_por_fkey";
            columns: ["condicao_registrada_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contratos_criado_por_fkey";
            columns: ["criado_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contratos_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contratos_negocio_empresa_fk";
            columns: ["negocio_id", "empresa_id"];
            isOneToOne: false;
            referencedRelation: "negocios";
            referencedColumns: ["id", "empresa_id"];
          },
          {
            foreignKeyName: "contratos_negocio_id_fkey";
            columns: ["negocio_id"];
            isOneToOne: true;
            referencedRelation: "negocios";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contratos_responsavel_assinatura_id_fkey";
            columns: ["responsavel_assinatura_id"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contratos_texto_editado_por_fkey";
            columns: ["texto_editado_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
        ];
      };
      contratos_geracoes: {
        Row: {
          condicao: Json | null;
          conteudo: string;
          created_at: string;
          empresa_id: string;
          id: string;
          membro_id: string;
          motivo: string;
          negocio_id: string;
          valor: number | null;
        };
        ComputedFields: never;
        Insert: {
          condicao?: Json | null;
          conteudo: string;
          created_at?: string;
          empresa_id: string;
          id?: string;
          membro_id: string;
          motivo?: string;
          negocio_id: string;
          valor?: number | null;
        };
        Update: {
          condicao?: Json | null;
          conteudo?: string;
          created_at?: string;
          empresa_id?: string;
          id?: string;
          membro_id?: string;
          motivo?: string;
          negocio_id?: string;
          valor?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "contratos_geracoes_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contratos_geracoes_membro_id_fkey";
            columns: ["membro_id"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contratos_geracoes_negocio_empresa_fk";
            columns: ["negocio_id", "empresa_id"];
            isOneToOne: false;
            referencedRelation: "negocios";
            referencedColumns: ["id", "empresa_id"];
          },
        ];
      };
      descontos_solicitacoes: {
        Row: {
          created_at: string;
          decidido_em: string | null;
          decidido_por: string | null;
          empresa_id: string;
          id: string;
          motivo: string;
          motivo_decisao: string | null;
          negocio_id: string;
          percentual: number;
          preco_sugerido: number | null;
          solicitado_por: string;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          decidido_em?: string | null;
          decidido_por?: string | null;
          empresa_id: string;
          id?: string;
          motivo: string;
          motivo_decisao?: string | null;
          negocio_id: string;
          percentual: number;
          preco_sugerido?: number | null;
          solicitado_por: string;
          status?: string;
        };
        Update: {
          created_at?: string;
          decidido_em?: string | null;
          decidido_por?: string | null;
          empresa_id?: string;
          id?: string;
          motivo?: string;
          motivo_decisao?: string | null;
          negocio_id?: string;
          percentual?: number;
          preco_sugerido?: number | null;
          solicitado_por?: string;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "descontos_solicitacoes_decidido_por_fkey";
            columns: ["decidido_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "descontos_solicitacoes_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "descontos_solicitacoes_negocio_id_fkey";
            columns: ["negocio_id"];
            isOneToOne: false;
            referencedRelation: "negocios";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "descontos_solicitacoes_solicitado_por_fkey";
            columns: ["solicitado_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
        ];
      };
      empresa_feriados: {
        Row: {
          created_at: string;
          data: string;
          empresa_id: string;
          id: string;
          nome: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          data: string;
          empresa_id: string;
          id?: string;
          nome: string;
        };
        Update: {
          created_at?: string;
          data?: string;
          empresa_id?: string;
          id?: string;
          nome?: string;
        };
        Relationships: [
          {
            foreignKeyName: "empresa_feriados_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      empresa_membros: {
        Row: {
          ativo: boolean;
          created_at: string;
          empresa_id: string;
          id: string;
          papel: Database["public"]["Enums"]["papel_membro"];
          perfil_gamificacao: Database["public"]["Enums"]["perfil_gamificacao"] | null;
          recebe_leads: boolean;
          recebeu_lead_em: string | null;
          status: Database["public"]["Enums"]["status_membro"];
          tipo_vendedor: Database["public"]["Enums"]["tipo_vendedor"] | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          ativo?: boolean;
          created_at?: string;
          empresa_id: string;
          id?: string;
          papel?: Database["public"]["Enums"]["papel_membro"];
          perfil_gamificacao?: Database["public"]["Enums"]["perfil_gamificacao"] | null;
          recebe_leads?: boolean;
          recebeu_lead_em?: string | null;
          status?: Database["public"]["Enums"]["status_membro"];
          tipo_vendedor?: Database["public"]["Enums"]["tipo_vendedor"] | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          ativo?: boolean;
          created_at?: string;
          empresa_id?: string;
          id?: string;
          papel?: Database["public"]["Enums"]["papel_membro"];
          perfil_gamificacao?: Database["public"]["Enums"]["perfil_gamificacao"] | null;
          recebe_leads?: boolean;
          recebeu_lead_em?: string | null;
          status?: Database["public"]["Enums"]["status_membro"];
          tipo_vendedor?: Database["public"]["Enums"]["tipo_vendedor"] | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "empresa_membros_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "empresa_membros_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "perfis";
            referencedColumns: ["id"];
          },
        ];
      };
      empresa_onboarding: {
        Row: {
          concluido_em: string | null;
          created_at: string;
          empresa_id: string;
          id: string;
          passo_atual: number;
          pulados: number[];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          concluido_em?: string | null;
          created_at?: string;
          empresa_id: string;
          id?: string;
          passo_atual?: number;
          pulados?: number[];
          updated_at?: string;
        };
        Update: {
          concluido_em?: string | null;
          created_at?: string;
          empresa_id?: string;
          id?: string;
          passo_atual?: number;
          pulados?: number[];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "empresa_onboarding_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: true;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      empresa_tela_entrada: {
        Row: {
          atualizado_por: string | null;
          created_at: string;
          empresa_id: string;
          faixa_caminho: string | null;
          faixa_usa_entrada: boolean;
          frase: string | null;
          id: string;
          imagem_caminho: string | null;
          texto: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          atualizado_por?: string | null;
          created_at?: string;
          empresa_id: string;
          faixa_caminho?: string | null;
          faixa_usa_entrada?: boolean;
          frase?: string | null;
          id?: string;
          imagem_caminho?: string | null;
          texto?: string | null;
          updated_at?: string;
        };
        Update: {
          atualizado_por?: string | null;
          created_at?: string;
          empresa_id?: string;
          faixa_caminho?: string | null;
          faixa_usa_entrada?: boolean;
          frase?: string | null;
          id?: string;
          imagem_caminho?: string | null;
          texto?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "empresa_tela_entrada_atualizado_por_fkey";
            columns: ["atualizado_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "empresa_tela_entrada_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: true;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      empresa_telas: {
        Row: {
          atualizado_por: string | null;
          created_at: string;
          desligadas: string[];
          empresa_id: string;
          id: string;
          setores_desligados: string[];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          atualizado_por?: string | null;
          created_at?: string;
          desligadas?: string[];
          empresa_id: string;
          id?: string;
          setores_desligados?: string[];
          updated_at?: string;
        };
        Update: {
          atualizado_por?: string | null;
          created_at?: string;
          desligadas?: string[];
          empresa_id?: string;
          id?: string;
          setores_desligados?: string[];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "empresa_telas_atualizado_por_fkey";
            columns: ["atualizado_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "empresa_telas_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: true;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      empresas: {
        Row: {
          cnpj: string | null;
          compras_atendido_por: Database["public"]["Enums"]["setor_obra"] | null;
          created_at: string;
          created_by: string | null;
          dias_considerado_parado: number;
          dias_uteis_gamificacao: number;
          eletroposto_ativo: boolean;
          horas_considerado_sem_contato: number;
          id: string;
          modo_distribuicao_leads: Database["public"]["Enums"]["modo_distribuicao_leads"];
          nome: string;
          percentual_leads_sdr: number;
          seq_negocio: number;
          seq_pedido_compra: number;
          situacao: Database["public"]["Enums"]["situacao_empresa"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          cnpj?: string | null;
          compras_atendido_por?: Database["public"]["Enums"]["setor_obra"] | null;
          created_at?: string;
          created_by?: string | null;
          dias_considerado_parado?: number;
          dias_uteis_gamificacao?: number;
          eletroposto_ativo?: boolean;
          horas_considerado_sem_contato?: number;
          id?: string;
          modo_distribuicao_leads?: Database["public"]["Enums"]["modo_distribuicao_leads"];
          nome: string;
          percentual_leads_sdr?: number;
          seq_negocio?: number;
          seq_pedido_compra?: number;
          situacao?: Database["public"]["Enums"]["situacao_empresa"];
          updated_at?: string;
        };
        Update: {
          cnpj?: string | null;
          compras_atendido_por?: Database["public"]["Enums"]["setor_obra"] | null;
          created_at?: string;
          created_by?: string | null;
          dias_considerado_parado?: number;
          dias_uteis_gamificacao?: number;
          eletroposto_ativo?: boolean;
          horas_considerado_sem_contato?: number;
          id?: string;
          modo_distribuicao_leads?: Database["public"]["Enums"]["modo_distribuicao_leads"];
          nome?: string;
          percentual_leads_sdr?: number;
          seq_negocio?: number;
          seq_pedido_compra?: number;
          situacao?: Database["public"]["Enums"]["situacao_empresa"];
          updated_at?: string;
        };
        Relationships: [];
      };
      engenharia_checklist_modelo: {
        Row: {
          ativo: boolean;
          concessionaria_id: string;
          condicoes: NonNullable<Json>;
          created_at: string;
          descricao: string | null;
          documento_cliente: string | null;
          empresa_id: string;
          gera_procuracao: boolean;
          grupo: string;
          id: string;
          obrigatorio: boolean;
          ordem: number;
          titulo: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          ativo?: boolean;
          concessionaria_id: string;
          condicoes?: NonNullable<Json>;
          created_at?: string;
          descricao?: string | null;
          documento_cliente?: string | null;
          empresa_id: string;
          gera_procuracao?: boolean;
          grupo: string;
          id?: string;
          obrigatorio?: boolean;
          ordem?: number;
          titulo: string;
          updated_at?: string;
        };
        Update: {
          ativo?: boolean;
          concessionaria_id?: string;
          condicoes?: NonNullable<Json>;
          created_at?: string;
          descricao?: string | null;
          documento_cliente?: string | null;
          empresa_id?: string;
          gera_procuracao?: boolean;
          grupo?: string;
          id?: string;
          obrigatorio?: boolean;
          ordem?: number;
          titulo?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "engenharia_checklist_modelo_concessionaria_fk";
            columns: ["empresa_id", "concessionaria_id"];
            isOneToOne: false;
            referencedRelation: "concessionarias";
            referencedColumns: ["empresa_id", "id"];
          },
          {
            foreignKeyName: "engenharia_checklist_modelo_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      engenharia_marcos: {
        Row: {
          empresa_id: string;
          kwp: number;
          obras: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          empresa_id: string;
          kwp?: number;
          obras?: number;
          updated_at?: string;
        };
        Update: {
          empresa_id?: string;
          kwp?: number;
          obras?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "engenharia_marcos_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: true;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      engenharia_prazos: {
        Row: {
          chave: string;
          contagem: string;
          dias_uteis: number | null;
          empresa_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          chave: string;
          contagem?: string;
          dias_uteis?: number | null;
          empresa_id: string;
          updated_at?: string;
        };
        Update: {
          chave?: string;
          contagem?: string;
          dias_uteis?: number | null;
          empresa_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "engenharia_prazos_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      equipe_membros: {
        Row: {
          created_at: string;
          e_gestor: boolean;
          empresa_id: string;
          equipe_id: string;
          membro_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          e_gestor?: boolean;
          empresa_id: string;
          equipe_id: string;
          membro_id: string;
        };
        Update: {
          created_at?: string;
          e_gestor?: boolean;
          empresa_id?: string;
          equipe_id?: string;
          membro_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "equipe_membros_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "equipe_membros_equipe_id_fkey";
            columns: ["equipe_id"];
            isOneToOne: false;
            referencedRelation: "equipes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "equipe_membros_membro_id_fkey";
            columns: ["membro_id"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
        ];
      };
      equipes: {
        Row: {
          ativa: boolean;
          created_at: string;
          empresa_id: string;
          id: string;
          nome: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          ativa?: boolean;
          created_at?: string;
          empresa_id: string;
          id?: string;
          nome: string;
          updated_at?: string;
        };
        Update: {
          ativa?: boolean;
          created_at?: string;
          empresa_id?: string;
          id?: string;
          nome?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "equipes_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      equipes_instalacao: {
        Row: {
          ativa: boolean;
          created_at: string;
          empresa_id: string;
          id: string;
          nome: string;
          telefone: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          ativa?: boolean;
          created_at?: string;
          empresa_id: string;
          id?: string;
          nome: string;
          telefone?: string | null;
          updated_at?: string;
        };
        Update: {
          ativa?: boolean;
          created_at?: string;
          empresa_id?: string;
          id?: string;
          nome?: string;
          telefone?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "equipes_instalacao_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      etapas: {
        Row: {
          ativa: boolean;
          campos_obrigatorios: string[];
          chance_fechamento: number | null;
          cor: string | null;
          created_at: string;
          empresa_id: string;
          fecha_como: Database["public"]["Enums"]["status_negocio"] | null;
          funil_id: string;
          id: string;
          inicial: boolean;
          marca_negociacao: boolean;
          nome: string;
          ordem: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          ativa?: boolean;
          campos_obrigatorios?: string[];
          chance_fechamento?: number | null;
          cor?: string | null;
          created_at?: string;
          empresa_id: string;
          fecha_como?: Database["public"]["Enums"]["status_negocio"] | null;
          funil_id: string;
          id?: string;
          inicial?: boolean;
          marca_negociacao?: boolean;
          nome: string;
          ordem?: number;
          updated_at?: string;
        };
        Update: {
          ativa?: boolean;
          campos_obrigatorios?: string[];
          chance_fechamento?: number | null;
          cor?: string | null;
          created_at?: string;
          empresa_id?: string;
          fecha_como?: Database["public"]["Enums"]["status_negocio"] | null;
          funil_id?: string;
          id?: string;
          inicial?: boolean;
          marca_negociacao?: boolean;
          nome?: string;
          ordem?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "etapas_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "etapas_funil_id_fkey";
            columns: ["funil_id"];
            isOneToOne: false;
            referencedRelation: "funis";
            referencedColumns: ["id"];
          },
        ];
      };
      etiquetas: {
        Row: {
          ativa: boolean;
          cor: string | null;
          created_at: string;
          empresa_id: string;
          id: string;
          nome: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          ativa?: boolean;
          cor?: string | null;
          created_at?: string;
          empresa_id: string;
          id?: string;
          nome: string;
          updated_at?: string;
        };
        Update: {
          ativa?: boolean;
          cor?: string | null;
          created_at?: string;
          empresa_id?: string;
          id?: string;
          nome?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "etiquetas_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      eventos: {
        Row: {
          ator_id: string | null;
          beneficiario_id: string | null;
          created_at: string;
          empresa_id: string;
          entidade: string | null;
          entidade_id: string | null;
          id: number;
          payload: NonNullable<Json>;
          profile_at_event: Database["public"]["Enums"]["perfil_gamificacao"] | null;
          tipo: string;
        };
        ComputedFields: never;
        Insert: {
          ator_id?: string | null;
          beneficiario_id?: string | null;
          created_at?: string;
          empresa_id: string;
          entidade?: string | null;
          entidade_id?: string | null;
          id?: never;
          payload?: NonNullable<Json>;
          profile_at_event?: Database["public"]["Enums"]["perfil_gamificacao"] | null;
          tipo: string;
        };
        Update: {
          ator_id?: string | null;
          beneficiario_id?: string | null;
          created_at?: string;
          empresa_id?: string;
          entidade?: string | null;
          entidade_id?: string | null;
          id?: never;
          payload?: NonNullable<Json>;
          profile_at_event?: Database["public"]["Enums"]["perfil_gamificacao"] | null;
          tipo?: string;
        };
        Relationships: [
          {
            foreignKeyName: "eventos_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      fechamentos_mensais: {
        Row: {
          created_at: string;
          empresa_id: string;
          id: string;
          pago: boolean;
          pago_em: string | null;
          referencia: string;
          registrado_por: string | null;
          usuarios_ativos: number;
          valor_fixo: number;
          valor_por_usuario: number;
          valor_total: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          empresa_id: string;
          id?: string;
          pago?: boolean;
          pago_em?: string | null;
          referencia: string;
          registrado_por?: string | null;
          usuarios_ativos?: number;
          valor_fixo?: number;
          valor_por_usuario?: number;
          valor_total?: number;
        };
        Update: {
          created_at?: string;
          empresa_id?: string;
          id?: string;
          pago?: boolean;
          pago_em?: string | null;
          referencia?: string;
          registrado_por?: string | null;
          usuarios_ativos?: number;
          valor_fixo?: number;
          valor_por_usuario?: number;
          valor_total?: number;
        };
        Relationships: [
          {
            foreignKeyName: "fechamentos_mensais_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      fixacoes_telhado: {
        Row: {
          ativa: boolean;
          created_at: string;
          empresa_id: string;
          id: string;
          nome: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          ativa?: boolean;
          created_at?: string;
          empresa_id: string;
          id?: string;
          nome: string;
          updated_at?: string;
        };
        Update: {
          ativa?: boolean;
          created_at?: string;
          empresa_id?: string;
          id?: string;
          nome?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fixacoes_telhado_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      formularios: {
        Row: {
          ativo: boolean;
          created_at: string;
          empresa_id: string;
          funil_id: string;
          id: string;
          nome: string;
          origem_id: string;
          preenchimentos: number;
          token: string;
          updated_at: string;
          visualizacoes: number;
        };
        ComputedFields: never;
        Insert: {
          ativo?: boolean;
          created_at?: string;
          empresa_id: string;
          funil_id: string;
          id?: string;
          nome: string;
          origem_id: string;
          preenchimentos?: number;
          token?: string;
          updated_at?: string;
          visualizacoes?: number;
        };
        Update: {
          ativo?: boolean;
          created_at?: string;
          empresa_id?: string;
          funil_id?: string;
          id?: string;
          nome?: string;
          origem_id?: string;
          preenchimentos?: number;
          token?: string;
          updated_at?: string;
          visualizacoes?: number;
        };
        Relationships: [
          {
            foreignKeyName: "formularios_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "formularios_funil_id_fkey";
            columns: ["funil_id"];
            isOneToOne: false;
            referencedRelation: "funis";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "formularios_origem_id_fkey";
            columns: ["origem_id"];
            isOneToOne: false;
            referencedRelation: "origens";
            referencedColumns: ["id"];
          },
        ];
      };
      funis: {
        Row: {
          ativo: boolean;
          created_at: string;
          empresa_id: string;
          id: string;
          nome: string;
          ordem: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          ativo?: boolean;
          created_at?: string;
          empresa_id: string;
          id?: string;
          nome: string;
          ordem?: number;
          updated_at?: string;
        };
        Update: {
          ativo?: boolean;
          created_at?: string;
          empresa_id?: string;
          id?: string;
          nome?: string;
          ordem?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "funis_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      gamification_rules: {
        Row: {
          ativa: boolean;
          condicao: Json | null;
          created_at: string;
          criado_por: string | null;
          empresa_id: string;
          evento_tipo: string;
          id: string;
          limite_periodo: Database["public"]["Enums"]["periodo_limite_regra"] | null;
          limite_quantidade: number | null;
          moedas: number;
          nome: string;
          perfil_aplicavel: Database["public"]["Enums"]["perfil_gamificacao"] | null;
          tipo_negocio: Database["public"]["Enums"]["tipo_negocio"];
          unica_por_negocio: boolean;
          updated_at: string;
          xp: number;
        };
        ComputedFields: never;
        Insert: {
          ativa?: boolean;
          condicao?: Json | null;
          created_at?: string;
          criado_por?: string | null;
          empresa_id: string;
          evento_tipo: string;
          id?: string;
          limite_periodo?: Database["public"]["Enums"]["periodo_limite_regra"] | null;
          limite_quantidade?: number | null;
          moedas?: number;
          nome: string;
          perfil_aplicavel?: Database["public"]["Enums"]["perfil_gamificacao"] | null;
          tipo_negocio?: Database["public"]["Enums"]["tipo_negocio"];
          unica_por_negocio?: boolean;
          updated_at?: string;
          xp?: number;
        };
        Update: {
          ativa?: boolean;
          condicao?: Json | null;
          created_at?: string;
          criado_por?: string | null;
          empresa_id?: string;
          evento_tipo?: string;
          id?: string;
          limite_periodo?: Database["public"]["Enums"]["periodo_limite_regra"] | null;
          limite_quantidade?: number | null;
          moedas?: number;
          nome?: string;
          perfil_aplicavel?: Database["public"]["Enums"]["perfil_gamificacao"] | null;
          tipo_negocio?: Database["public"]["Enums"]["tipo_negocio"];
          unica_por_negocio?: boolean;
          updated_at?: string;
          xp?: number;
        };
        Relationships: [
          {
            foreignKeyName: "gamification_rules_criado_por_fkey";
            columns: ["criado_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "gamification_rules_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      google_agenda_conexoes: {
        Row: {
          created_at: string;
          email_google: string | null;
          empresa_id: string;
          id: string;
          membro_id: string;
          refresh_token: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email_google?: string | null;
          empresa_id: string;
          id?: string;
          membro_id: string;
          refresh_token: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          email_google?: string | null;
          empresa_id?: string;
          id?: string;
          membro_id?: string;
          refresh_token?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "google_agenda_conexoes_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "google_agenda_conexoes_membro_id_fkey";
            columns: ["membro_id"];
            isOneToOne: true;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
        ];
      };
      handoffs: {
        Row: {
          contato_id: string;
          created_at: string;
          de_membro_id: string | null;
          empresa_id: string;
          id: string;
          motivo_devolucao: string | null;
          negocio_id: string;
          observacoes: string | null;
          para_membro_id: string;
          perfil_sdr_credito: Database["public"]["Enums"]["perfil_gamificacao"] | null;
          qualificacao_snapshot: NonNullable<Json>;
          respondido_em: string | null;
          respondido_por: string | null;
          status: string;
          status_qualificacao: string;
        };
        ComputedFields: never;
        Insert: {
          contato_id: string;
          created_at?: string;
          de_membro_id?: string | null;
          empresa_id: string;
          id?: string;
          motivo_devolucao?: string | null;
          negocio_id: string;
          observacoes?: string | null;
          para_membro_id: string;
          perfil_sdr_credito?: Database["public"]["Enums"]["perfil_gamificacao"] | null;
          qualificacao_snapshot?: NonNullable<Json>;
          respondido_em?: string | null;
          respondido_por?: string | null;
          status?: string;
          status_qualificacao: string;
        };
        Update: {
          contato_id?: string;
          created_at?: string;
          de_membro_id?: string | null;
          empresa_id?: string;
          id?: string;
          motivo_devolucao?: string | null;
          negocio_id?: string;
          observacoes?: string | null;
          para_membro_id?: string;
          perfil_sdr_credito?: Database["public"]["Enums"]["perfil_gamificacao"] | null;
          qualificacao_snapshot?: NonNullable<Json>;
          respondido_em?: string | null;
          respondido_por?: string | null;
          status?: string;
          status_qualificacao?: string;
        };
        Relationships: [
          {
            foreignKeyName: "handoffs_contato_id_fkey";
            columns: ["contato_id"];
            isOneToOne: false;
            referencedRelation: "contatos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "handoffs_de_membro_id_fkey";
            columns: ["de_membro_id"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "handoffs_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "handoffs_negocio_id_fkey";
            columns: ["negocio_id"];
            isOneToOne: false;
            referencedRelation: "negocios";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "handoffs_para_membro_id_fkey";
            columns: ["para_membro_id"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "handoffs_respondido_por_fkey";
            columns: ["respondido_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
        ];
      };
      handoffs_feedback: {
        Row: {
          autor_id: string;
          created_at: string;
          empresa_id: string;
          feedback: string;
          handoff_id: string;
          id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          autor_id: string;
          created_at?: string;
          empresa_id: string;
          feedback: string;
          handoff_id: string;
          id?: string;
          updated_at?: string;
        };
        Update: {
          autor_id?: string;
          created_at?: string;
          empresa_id?: string;
          feedback?: string;
          handoff_id?: string;
          id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "handoffs_feedback_autor_id_fkey";
            columns: ["autor_id"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "handoffs_feedback_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "handoffs_feedback_handoff_id_fkey";
            columns: ["handoff_id"];
            isOneToOne: true;
            referencedRelation: "handoffs";
            referencedColumns: ["id"];
          },
        ];
      };
      historico_etapas: {
        Row: {
          empresa_id: string;
          entrou_em: string;
          etapa_id: string;
          id: number;
          movido_por: string | null;
          negocio_id: string;
          saiu_em: string | null;
        };
        ComputedFields: never;
        Insert: {
          empresa_id: string;
          entrou_em?: string;
          etapa_id: string;
          id?: never;
          movido_por?: string | null;
          negocio_id: string;
          saiu_em?: string | null;
        };
        Update: {
          empresa_id?: string;
          entrou_em?: string;
          etapa_id?: string;
          id?: never;
          movido_por?: string | null;
          negocio_id?: string;
          saiu_em?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "historico_etapas_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "historico_etapas_etapa_id_fkey";
            columns: ["etapa_id"];
            isOneToOne: false;
            referencedRelation: "etapas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "historico_etapas_negocio_id_fkey";
            columns: ["negocio_id"];
            isOneToOne: false;
            referencedRelation: "negocios";
            referencedColumns: ["id"];
          },
        ];
      };
      kit_componentes: {
        Row: {
          created_at: string;
          descricao: string;
          empresa_id: string;
          id: string;
          material_id: string | null;
          negocio_id: string;
          ordem: number;
          potencia_w: number | null;
          preco_venda_manual: number | null;
          quantidade: number;
          tipo: Database["public"]["Enums"]["tipo_componente_kit"];
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          descricao: string;
          empresa_id: string;
          id?: string;
          material_id?: string | null;
          negocio_id: string;
          ordem?: number;
          potencia_w?: number | null;
          preco_venda_manual?: number | null;
          quantidade?: number;
          tipo: Database["public"]["Enums"]["tipo_componente_kit"];
        };
        Update: {
          created_at?: string;
          descricao?: string;
          empresa_id?: string;
          id?: string;
          material_id?: string | null;
          negocio_id?: string;
          ordem?: number;
          potencia_w?: number | null;
          preco_venda_manual?: number | null;
          quantidade?: number;
          tipo?: Database["public"]["Enums"]["tipo_componente_kit"];
        };
        Relationships: [
          {
            foreignKeyName: "kit_componentes_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kit_componentes_material_fk";
            columns: ["empresa_id", "material_id"];
            isOneToOne: false;
            referencedRelation: "compras_materiais";
            referencedColumns: ["empresa_id", "id"];
          },
          {
            foreignKeyName: "kit_componentes_negocio_id_fkey";
            columns: ["negocio_id"];
            isOneToOne: false;
            referencedRelation: "negocios";
            referencedColumns: ["id"];
          },
        ];
      };
      kits_solares: {
        Row: {
          ativo: boolean;
          created_at: string;
          descricao: string | null;
          empresa_id: string;
          id: string;
          nome: string;
          potencia_kwp: number;
          preco: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          ativo?: boolean;
          created_at?: string;
          descricao?: string | null;
          empresa_id: string;
          id?: string;
          nome: string;
          potencia_kwp: number;
          preco: number;
          updated_at?: string;
        };
        Update: {
          ativo?: boolean;
          created_at?: string;
          descricao?: string | null;
          empresa_id?: string;
          id?: string;
          nome?: string;
          potencia_kwp?: number;
          preco?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "kits_solares_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      logs_auditoria: {
        Row: {
          acao: string;
          created_at: string;
          dados_antes: Json | null;
          dados_depois: Json | null;
          empresa_id: string | null;
          entidade: string;
          entidade_id: string | null;
          id: number;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          acao: string;
          created_at?: string;
          dados_antes?: Json | null;
          dados_depois?: Json | null;
          empresa_id?: string | null;
          entidade: string;
          entidade_id?: string | null;
          id?: never;
          user_id?: string | null;
        };
        Update: {
          acao?: string;
          created_at?: string;
          dados_antes?: Json | null;
          dados_depois?: Json | null;
          empresa_id?: string | null;
          entidade?: string;
          entidade_id?: string | null;
          id?: never;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "logs_auditoria_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      membro_setores_obra: {
        Row: {
          capacidade: Database["public"]["Enums"]["capacidade_obra"];
          created_at: string;
          definido_por_user_id: string | null;
          empresa_id: string;
          membro_id: string;
          principal: boolean;
          setor: Database["public"]["Enums"]["setor_obra"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          capacidade: Database["public"]["Enums"]["capacidade_obra"];
          created_at?: string;
          definido_por_user_id?: string | null;
          empresa_id: string;
          membro_id: string;
          principal?: boolean;
          setor: Database["public"]["Enums"]["setor_obra"];
          updated_at?: string;
        };
        Update: {
          capacidade?: Database["public"]["Enums"]["capacidade_obra"];
          created_at?: string;
          definido_por_user_id?: string | null;
          empresa_id?: string;
          membro_id?: string;
          principal?: boolean;
          setor?: Database["public"]["Enums"]["setor_obra"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "membro_setores_obra_empresa_id_membro_id_fkey";
            columns: ["empresa_id", "membro_id"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["empresa_id", "id"];
          },
        ];
      };
      membro_setores_obra_historico: {
        Row: {
          autor_contexto: Json | null;
          autor_membro_id: string | null;
          autor_user_id: string | null;
          capacidade_antes: Database["public"]["Enums"]["capacidade_obra"] | null;
          capacidade_depois: Database["public"]["Enums"]["capacidade_obra"] | null;
          created_at: string;
          empresa_id: string;
          id: number;
          membro_id: string;
          origem: string;
          setor: Database["public"]["Enums"]["setor_obra"];
        };
        ComputedFields: never;
        Insert: {
          autor_contexto?: Json | null;
          autor_membro_id?: string | null;
          autor_user_id?: string | null;
          capacidade_antes?: Database["public"]["Enums"]["capacidade_obra"] | null;
          capacidade_depois?: Database["public"]["Enums"]["capacidade_obra"] | null;
          created_at?: string;
          empresa_id: string;
          id?: never;
          membro_id: string;
          origem?: string;
          setor: Database["public"]["Enums"]["setor_obra"];
        };
        Update: {
          autor_contexto?: Json | null;
          autor_membro_id?: string | null;
          autor_user_id?: string | null;
          capacidade_antes?: Database["public"]["Enums"]["capacidade_obra"] | null;
          capacidade_depois?: Database["public"]["Enums"]["capacidade_obra"] | null;
          created_at?: string;
          empresa_id?: string;
          id?: never;
          membro_id?: string;
          origem?: string;
          setor?: Database["public"]["Enums"]["setor_obra"];
        };
        Relationships: [
          {
            foreignKeyName: "membro_setores_obra_historico_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      metas: {
        Row: {
          ativa: boolean;
          created_at: string;
          criado_por: string | null;
          empresa_id: string;
          id: string;
          membro_id: string;
          metrica: Database["public"]["Enums"]["metrica_meta"];
          periodo_fim: string;
          periodo_inicio: string;
          titulo: string;
          updated_at: string;
          valor_alvo: number;
        };
        ComputedFields: never;
        Insert: {
          ativa?: boolean;
          created_at?: string;
          criado_por?: string | null;
          empresa_id: string;
          id?: string;
          membro_id: string;
          metrica: Database["public"]["Enums"]["metrica_meta"];
          periodo_fim: string;
          periodo_inicio: string;
          titulo: string;
          updated_at?: string;
          valor_alvo: number;
        };
        Update: {
          ativa?: boolean;
          created_at?: string;
          criado_por?: string | null;
          empresa_id?: string;
          id?: string;
          membro_id?: string;
          metrica?: Database["public"]["Enums"]["metrica_meta"];
          periodo_fim?: string;
          periodo_inicio?: string;
          titulo?: string;
          updated_at?: string;
          valor_alvo?: number;
        };
        Relationships: [
          {
            foreignKeyName: "metas_criado_por_fkey";
            columns: ["criado_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "metas_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "metas_membro_id_fkey";
            columns: ["membro_id"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
        ];
      };
      modelos_contrato: {
        Row: {
          atualizado_por: string | null;
          conteudo: string;
          created_at: string;
          empresa_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          atualizado_por?: string | null;
          conteudo?: string;
          created_at?: string;
          empresa_id: string;
          updated_at?: string;
        };
        Update: {
          atualizado_por?: string | null;
          conteudo?: string;
          created_at?: string;
          empresa_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "modelos_contrato_atualizado_por_fkey";
            columns: ["atualizado_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "modelos_contrato_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: true;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      modelos_procuracao: {
        Row: {
          atualizado_por: string | null;
          conteudo: string;
          created_at: string;
          empresa_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          atualizado_por?: string | null;
          conteudo?: string;
          created_at?: string;
          empresa_id: string;
          updated_at?: string;
        };
        Update: {
          atualizado_por?: string | null;
          conteudo?: string;
          created_at?: string;
          empresa_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "modelos_procuracao_atualizado_por_fkey";
            columns: ["atualizado_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "modelos_procuracao_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: true;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      motivos_perda: {
        Row: {
          ativo: boolean;
          created_at: string;
          empresa_id: string;
          id: string;
          nome: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          ativo?: boolean;
          created_at?: string;
          empresa_id: string;
          id?: string;
          nome: string;
          updated_at?: string;
        };
        Update: {
          ativo?: boolean;
          created_at?: string;
          empresa_id?: string;
          id?: string;
          nome?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "motivos_perda_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      negocio_custo_kit: {
        Row: {
          calculado_em: string;
          custo_itens: number;
          empresa_id: string;
          itens: NonNullable<Json>;
          negocio_id: string;
          parcial: boolean;
        };
        ComputedFields: never;
        Insert: {
          calculado_em?: string;
          custo_itens: number;
          empresa_id: string;
          itens?: NonNullable<Json>;
          negocio_id: string;
          parcial?: boolean;
        };
        Update: {
          calculado_em?: string;
          custo_itens?: number;
          empresa_id?: string;
          itens?: NonNullable<Json>;
          negocio_id?: string;
          parcial?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "negocio_custo_kit_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "negocio_custo_kit_negocio_id_fkey";
            columns: ["negocio_id"];
            isOneToOne: true;
            referencedRelation: "negocios";
            referencedColumns: ["id"];
          },
        ];
      };
      negocio_etiquetas: {
        Row: {
          created_at: string;
          empresa_id: string;
          etiqueta_id: string;
          negocio_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          empresa_id: string;
          etiqueta_id: string;
          negocio_id: string;
        };
        Update: {
          created_at?: string;
          empresa_id?: string;
          etiqueta_id?: string;
          negocio_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "negocio_etiquetas_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "negocio_etiquetas_etiqueta_id_fkey";
            columns: ["etiqueta_id"];
            isOneToOne: false;
            referencedRelation: "etiquetas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "negocio_etiquetas_negocio_id_fkey";
            columns: ["negocio_id"];
            isOneToOne: false;
            referencedRelation: "negocios";
            referencedColumns: ["id"];
          },
        ];
      };
      negocio_precificacao: {
        Row: {
          avisos: NonNullable<Json>;
          calculado_em: string;
          empresa_id: string;
          negocio_id: string;
          preco_sugerido: number | null;
        };
        ComputedFields: never;
        Insert: {
          avisos?: NonNullable<Json>;
          calculado_em?: string;
          empresa_id: string;
          negocio_id: string;
          preco_sugerido?: number | null;
        };
        Update: {
          avisos?: NonNullable<Json>;
          calculado_em?: string;
          empresa_id?: string;
          negocio_id?: string;
          preco_sugerido?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "negocio_precificacao_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "negocio_precificacao_negocio_id_fkey";
            columns: ["negocio_id"];
            isOneToOne: true;
            referencedRelation: "negocios";
            referencedColumns: ["id"];
          },
        ];
      };
      negocios: {
        Row: {
          arquivado_em: string | null;
          arquivado_por: string | null;
          autoconsumo_percentual: number | null;
          consumo_estimado_kwh: number | null;
          consumo_medio_kwh: number | null;
          consumo_mensal_kwh: number[] | null;
          contato_id: string;
          created_at: string;
          criado_por: string | null;
          descricao: string | null;
          empresa_id: string;
          endereco_instalacao: string | null;
          estrutura_telhado: string | null;
          etapa_desde: string;
          etapa_id: string;
          fechado_em: string | null;
          fechamento_previsto: string | null;
          fechamento_previsto_em: string | null;
          funil_id: string;
          handoff_origem_id: string | null;
          icms: number | null;
          id: string;
          iluminacao_publica_mensal: number;
          motivo_arquivamento: string | null;
          motivo_perda_detalhe: string | null;
          motivo_perda_id: string | null;
          numero: number;
          origem_id: string | null;
          padrao_cliente: string | null;
          perfil_respondido_em: string | null;
          qualif_busca_financiamento: boolean | null;
          qualif_distribuidora: string | null;
          qualif_e_decisor: boolean | null;
          qualif_forma_pagamento: string | null;
          qualif_imovel_proprio: boolean | null;
          qualif_objetivo: string | null;
          qualif_observacoes: string | null;
          qualif_orcamento_outra_empresa: boolean | null;
          qualif_outro_decisor: boolean | null;
          qualif_participantes_decisao: string | null;
          qualif_possui_conta_energia: boolean | null;
          qualif_prazo_instalacao: string | null;
          qualif_tipo_cliente: string | null;
          responsavel_id: string | null;
          status: Database["public"]["Enums"]["status_negocio"];
          tarifa_efetiva_kwh: number | null;
          tipo: Database["public"]["Enums"]["tipo_negocio"];
          tipo_sistema: string;
          tipo_telhado: string | null;
          titulo: string;
          unidade_consumidora: string | null;
          updated_at: string;
          valor: number | null;
          valor_conta_energia: number | null;
        };
        ComputedFields: never;
        Insert: {
          arquivado_em?: string | null;
          arquivado_por?: string | null;
          autoconsumo_percentual?: number | null;
          consumo_estimado_kwh?: number | null;
          consumo_medio_kwh?: number | null;
          consumo_mensal_kwh?: number[] | null;
          contato_id: string;
          created_at?: string;
          criado_por?: string | null;
          descricao?: string | null;
          empresa_id: string;
          endereco_instalacao?: string | null;
          estrutura_telhado?: string | null;
          etapa_desde?: string;
          etapa_id: string;
          fechado_em?: string | null;
          fechamento_previsto?: string | null;
          fechamento_previsto_em?: string | null;
          funil_id: string;
          handoff_origem_id?: string | null;
          icms?: number | null;
          id?: string;
          iluminacao_publica_mensal?: number;
          motivo_arquivamento?: string | null;
          motivo_perda_detalhe?: string | null;
          motivo_perda_id?: string | null;
          numero?: number;
          origem_id?: string | null;
          padrao_cliente?: string | null;
          perfil_respondido_em?: string | null;
          qualif_busca_financiamento?: boolean | null;
          qualif_distribuidora?: string | null;
          qualif_e_decisor?: boolean | null;
          qualif_forma_pagamento?: string | null;
          qualif_imovel_proprio?: boolean | null;
          qualif_objetivo?: string | null;
          qualif_observacoes?: string | null;
          qualif_orcamento_outra_empresa?: boolean | null;
          qualif_outro_decisor?: boolean | null;
          qualif_participantes_decisao?: string | null;
          qualif_possui_conta_energia?: boolean | null;
          qualif_prazo_instalacao?: string | null;
          qualif_tipo_cliente?: string | null;
          responsavel_id?: string | null;
          status?: Database["public"]["Enums"]["status_negocio"];
          tarifa_efetiva_kwh?: number | null;
          tipo?: Database["public"]["Enums"]["tipo_negocio"];
          tipo_sistema?: string;
          tipo_telhado?: string | null;
          titulo: string;
          unidade_consumidora?: string | null;
          updated_at?: string;
          valor?: number | null;
          valor_conta_energia?: number | null;
        };
        Update: {
          arquivado_em?: string | null;
          arquivado_por?: string | null;
          autoconsumo_percentual?: number | null;
          consumo_estimado_kwh?: number | null;
          consumo_medio_kwh?: number | null;
          consumo_mensal_kwh?: number[] | null;
          contato_id?: string;
          created_at?: string;
          criado_por?: string | null;
          descricao?: string | null;
          empresa_id?: string;
          endereco_instalacao?: string | null;
          estrutura_telhado?: string | null;
          etapa_desde?: string;
          etapa_id?: string;
          fechado_em?: string | null;
          fechamento_previsto?: string | null;
          fechamento_previsto_em?: string | null;
          funil_id?: string;
          handoff_origem_id?: string | null;
          icms?: number | null;
          id?: string;
          iluminacao_publica_mensal?: number;
          motivo_arquivamento?: string | null;
          motivo_perda_detalhe?: string | null;
          motivo_perda_id?: string | null;
          numero?: number;
          origem_id?: string | null;
          padrao_cliente?: string | null;
          perfil_respondido_em?: string | null;
          qualif_busca_financiamento?: boolean | null;
          qualif_distribuidora?: string | null;
          qualif_e_decisor?: boolean | null;
          qualif_forma_pagamento?: string | null;
          qualif_imovel_proprio?: boolean | null;
          qualif_objetivo?: string | null;
          qualif_observacoes?: string | null;
          qualif_orcamento_outra_empresa?: boolean | null;
          qualif_outro_decisor?: boolean | null;
          qualif_participantes_decisao?: string | null;
          qualif_possui_conta_energia?: boolean | null;
          qualif_prazo_instalacao?: string | null;
          qualif_tipo_cliente?: string | null;
          responsavel_id?: string | null;
          status?: Database["public"]["Enums"]["status_negocio"];
          tarifa_efetiva_kwh?: number | null;
          tipo?: Database["public"]["Enums"]["tipo_negocio"];
          tipo_sistema?: string;
          tipo_telhado?: string | null;
          titulo?: string;
          unidade_consumidora?: string | null;
          updated_at?: string;
          valor?: number | null;
          valor_conta_energia?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "negocios_arquivado_por_fkey";
            columns: ["arquivado_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "negocios_contato_id_fkey";
            columns: ["contato_id"];
            isOneToOne: false;
            referencedRelation: "contatos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "negocios_criado_por_fkey";
            columns: ["criado_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "negocios_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "negocios_etapa_id_fkey";
            columns: ["etapa_id"];
            isOneToOne: false;
            referencedRelation: "etapas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "negocios_funil_id_fkey";
            columns: ["funil_id"];
            isOneToOne: false;
            referencedRelation: "funis";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "negocios_handoff_origem_id_fkey";
            columns: ["handoff_origem_id"];
            isOneToOne: false;
            referencedRelation: "handoffs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "negocios_motivo_perda_id_fkey";
            columns: ["motivo_perda_id"];
            isOneToOne: false;
            referencedRelation: "motivos_perda";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "negocios_origem_id_fkey";
            columns: ["origem_id"];
            isOneToOne: false;
            referencedRelation: "origens";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "negocios_responsavel_id_fkey";
            columns: ["responsavel_id"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
        ];
      };
      negocios_eletroposto: {
        Row: {
          atualizado_por: string | null;
          created_at: string;
          criado_por: string | null;
          emitida_em: string;
          empresa_id: string;
          local_proprio: boolean;
          modelos: string[];
          negocio_id: string;
          precos: NonNullable<Json>;
          token: string;
          updated_at: string;
          usina_fv: boolean;
        };
        ComputedFields: never;
        Insert: {
          atualizado_por?: string | null;
          created_at?: string;
          criado_por?: string | null;
          emitida_em?: string;
          empresa_id: string;
          local_proprio: boolean;
          modelos: string[];
          negocio_id: string;
          precos: NonNullable<Json>;
          token?: string;
          updated_at?: string;
          usina_fv: boolean;
        };
        Update: {
          atualizado_por?: string | null;
          created_at?: string;
          criado_por?: string | null;
          emitida_em?: string;
          empresa_id?: string;
          local_proprio?: boolean;
          modelos?: string[];
          negocio_id?: string;
          precos?: NonNullable<Json>;
          token?: string;
          updated_at?: string;
          usina_fv?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "negocios_eletroposto_atualizado_por_fkey";
            columns: ["atualizado_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "negocios_eletroposto_criado_por_fkey";
            columns: ["criado_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "negocios_eletroposto_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "negocios_eletroposto_negocio_id_fkey";
            columns: ["negocio_id"];
            isOneToOne: true;
            referencedRelation: "negocios";
            referencedColumns: ["id"];
          },
        ];
      };
      niveis_gamificacao: {
        Row: {
          ativa: boolean;
          empresa_id: string;
          nivel: number;
          nome: string | null;
          xp_minimo: number;
        };
        ComputedFields: never;
        Insert: {
          ativa?: boolean;
          empresa_id: string;
          nivel: number;
          nome?: string | null;
          xp_minimo: number;
        };
        Update: {
          ativa?: boolean;
          empresa_id?: string;
          nivel?: number;
          nome?: string | null;
          xp_minimo?: number;
        };
        Relationships: [
          {
            foreignKeyName: "niveis_gamificacao_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      notas: {
        Row: {
          autor_id: string | null;
          created_at: string;
          empresa_id: string;
          id: string;
          negocio_id: string;
          texto: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          autor_id?: string | null;
          created_at?: string;
          empresa_id: string;
          id?: string;
          negocio_id: string;
          texto: string;
          updated_at?: string;
        };
        Update: {
          autor_id?: string | null;
          created_at?: string;
          empresa_id?: string;
          id?: string;
          negocio_id?: string;
          texto?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notas_autor_id_fkey";
            columns: ["autor_id"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "notas_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "notas_negocio_id_fkey";
            columns: ["negocio_id"];
            isOneToOne: false;
            referencedRelation: "negocios";
            referencedColumns: ["id"];
          },
        ];
      };
      notificacoes: {
        Row: {
          created_at: string;
          empresa_id: string;
          id: string;
          lida_em: string | null;
          link: string | null;
          membro_id: string;
          mensagem: string;
          tipo: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          empresa_id: string;
          id?: string;
          lida_em?: string | null;
          link?: string | null;
          membro_id: string;
          mensagem: string;
          tipo: string;
        };
        Update: {
          created_at?: string;
          empresa_id?: string;
          id?: string;
          lida_em?: string | null;
          link?: string | null;
          membro_id?: string;
          mensagem?: string;
          tipo?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notificacoes_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "notificacoes_membro_id_fkey";
            columns: ["membro_id"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
        ];
      };
      obra_checklist: {
        Row: {
          anotacao: string | null;
          empresa_id: string;
          etapa: Database["public"]["Enums"]["etapa_checklist_obra"];
          feita_em: string | null;
          marcada_em: string | null;
          marcada_por: string | null;
          nao_se_aplica_motivo: string | null;
          obra_id: string;
          prevista_para: string | null;
        };
        ComputedFields: never;
        Insert: {
          anotacao?: string | null;
          empresa_id: string;
          etapa: Database["public"]["Enums"]["etapa_checklist_obra"];
          feita_em?: string | null;
          marcada_em?: string | null;
          marcada_por?: string | null;
          nao_se_aplica_motivo?: string | null;
          obra_id: string;
          prevista_para?: string | null;
        };
        Update: {
          anotacao?: string | null;
          empresa_id?: string;
          etapa?: Database["public"]["Enums"]["etapa_checklist_obra"];
          feita_em?: string | null;
          marcada_em?: string | null;
          marcada_por?: string | null;
          nao_se_aplica_motivo?: string | null;
          obra_id?: string;
          prevista_para?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "obra_checklist_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "obra_checklist_marcada_por_fkey";
            columns: ["marcada_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "obra_checklist_obra_id_fkey";
            columns: ["obra_id"];
            isOneToOne: false;
            referencedRelation: "obras";
            referencedColumns: ["id"];
          },
        ];
      };
      obra_checklist_fotos: {
        Row: {
          caminho: string;
          created_at: string;
          empresa_id: string;
          enviada_por: string | null;
          etapa: Database["public"]["Enums"]["etapa_checklist_obra"];
          id: string;
          obra_id: string;
        };
        ComputedFields: never;
        Insert: {
          caminho: string;
          created_at?: string;
          empresa_id: string;
          enviada_por?: string | null;
          etapa: Database["public"]["Enums"]["etapa_checklist_obra"];
          id?: string;
          obra_id: string;
        };
        Update: {
          caminho?: string;
          created_at?: string;
          empresa_id?: string;
          enviada_por?: string | null;
          etapa?: Database["public"]["Enums"]["etapa_checklist_obra"];
          id?: string;
          obra_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "obra_checklist_fotos_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "obra_checklist_fotos_enviada_por_fkey";
            columns: ["enviada_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "obra_checklist_fotos_obra_id_etapa_fkey";
            columns: ["obra_id", "etapa"];
            isOneToOne: false;
            referencedRelation: "obra_checklist";
            referencedColumns: ["obra_id", "etapa"];
          },
        ];
      };
      obra_cliente: {
        Row: {
          created_at: string;
          dados: NonNullable<Json>;
          empresa_id: string;
          obra_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          dados: NonNullable<Json>;
          empresa_id: string;
          obra_id: string;
        };
        Update: {
          created_at?: string;
          dados?: NonNullable<Json>;
          empresa_id?: string;
          obra_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "obra_cliente_empresa_id_obra_id_fkey";
            columns: ["empresa_id", "obra_id"];
            isOneToOne: false;
            referencedRelation: "obras";
            referencedColumns: ["empresa_id", "id"];
          },
        ];
      };
      obra_contas_pagar: {
        Row: {
          categoria: string;
          comprovante_caminho: string | null;
          comprovante_nome: string | null;
          created_at: string;
          criado_por: string | null;
          custo_id: string | null;
          descricao: string | null;
          empresa_id: string;
          encerrada_em: string | null;
          encerrada_por: string | null;
          fornecedor: string;
          id: string;
          motivo: string | null;
          nf_anexada_em: string | null;
          nf_caminho: string | null;
          nf_nome: string | null;
          obra_id: string;
          pago_em: string | null;
          pago_por: string | null;
          situacao: string;
          updated_at: string;
          valor: number;
          vencimento: string;
        };
        ComputedFields: never;
        Insert: {
          categoria: string;
          comprovante_caminho?: string | null;
          comprovante_nome?: string | null;
          created_at?: string;
          criado_por?: string | null;
          custo_id?: string | null;
          descricao?: string | null;
          empresa_id: string;
          encerrada_em?: string | null;
          encerrada_por?: string | null;
          fornecedor: string;
          id?: string;
          motivo?: string | null;
          nf_anexada_em?: string | null;
          nf_caminho?: string | null;
          nf_nome?: string | null;
          obra_id: string;
          pago_em?: string | null;
          pago_por?: string | null;
          situacao?: string;
          updated_at?: string;
          valor: number;
          vencimento: string;
        };
        Update: {
          categoria?: string;
          comprovante_caminho?: string | null;
          comprovante_nome?: string | null;
          created_at?: string;
          criado_por?: string | null;
          custo_id?: string | null;
          descricao?: string | null;
          empresa_id?: string;
          encerrada_em?: string | null;
          encerrada_por?: string | null;
          fornecedor?: string;
          id?: string;
          motivo?: string | null;
          nf_anexada_em?: string | null;
          nf_caminho?: string | null;
          nf_nome?: string | null;
          obra_id?: string;
          pago_em?: string | null;
          pago_por?: string | null;
          situacao?: string;
          updated_at?: string;
          valor?: number;
          vencimento?: string;
        };
        Relationships: [
          {
            foreignKeyName: "obra_contas_pagar_custo_id_fkey";
            columns: ["custo_id"];
            isOneToOne: true;
            referencedRelation: "obra_custos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "obra_contas_pagar_empresa_id_obra_id_fkey";
            columns: ["empresa_id", "obra_id"];
            isOneToOne: false;
            referencedRelation: "obras";
            referencedColumns: ["empresa_id", "id"];
          },
        ];
      };
      obra_custos: {
        Row: {
          categoria: string;
          created_at: string;
          descricao: string;
          empresa_id: string;
          estorna_id: string | null;
          id: string;
          obra_id: string;
          ocorrido_em: string;
          registrado_por: string | null;
          valor: number;
        };
        ComputedFields: never;
        Insert: {
          categoria: string;
          created_at?: string;
          descricao: string;
          empresa_id: string;
          estorna_id?: string | null;
          id?: string;
          obra_id: string;
          ocorrido_em: string;
          registrado_por?: string | null;
          valor: number;
        };
        Update: {
          categoria?: string;
          created_at?: string;
          descricao?: string;
          empresa_id?: string;
          estorna_id?: string | null;
          id?: string;
          obra_id?: string;
          ocorrido_em?: string;
          registrado_por?: string | null;
          valor?: number;
        };
        Relationships: [
          {
            foreignKeyName: "obra_custos_empresa_id_obra_id_fkey";
            columns: ["empresa_id", "obra_id"];
            isOneToOne: false;
            referencedRelation: "obras";
            referencedColumns: ["empresa_id", "id"];
          },
          {
            foreignKeyName: "obra_custos_estorna_id_fkey";
            columns: ["estorna_id"];
            isOneToOne: false;
            referencedRelation: "obra_custos";
            referencedColumns: ["id"];
          },
        ];
      };
      obra_dados_comerciais: {
        Row: {
          created_at: string;
          empresa_id: string;
          obra_id: string;
          snapshot: NonNullable<Json>;
          snapshot_versao: number;
          updated_at: string;
          valor_vendido: number | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          empresa_id: string;
          obra_id: string;
          snapshot: NonNullable<Json>;
          snapshot_versao?: number;
          updated_at?: string;
          valor_vendido?: number | null;
        };
        Update: {
          created_at?: string;
          empresa_id?: string;
          obra_id?: string;
          snapshot?: NonNullable<Json>;
          snapshot_versao?: number;
          updated_at?: string;
          valor_vendido?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "obra_dados_comerciais_empresa_id_obra_id_fkey";
            columns: ["empresa_id", "obra_id"];
            isOneToOne: false;
            referencedRelation: "obras";
            referencedColumns: ["empresa_id", "id"];
          },
        ];
      };
      obra_deducoes: {
        Row: {
          comissoes_percentual: number;
          empresa_id: string;
          impostos_percentual: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          comissoes_percentual?: number;
          empresa_id: string;
          impostos_percentual?: number;
          updated_at?: string;
        };
        Update: {
          comissoes_percentual?: number;
          empresa_id?: string;
          impostos_percentual?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "obra_deducoes_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: true;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      obra_engenharia_documentos: {
        Row: {
          anexo_origem_id: string | null;
          caminho: string;
          created_at: string;
          do_negocio: boolean;
          empresa_id: string;
          enviado_por: string | null;
          id: string;
          item_id: string;
          nome: string;
          obra_id: string;
          tamanho: number;
          tipo_mime: string | null;
          versao: number;
        };
        ComputedFields: never;
        Insert: {
          anexo_origem_id?: string | null;
          caminho: string;
          created_at?: string;
          do_negocio?: boolean;
          empresa_id: string;
          enviado_por?: string | null;
          id?: string;
          item_id: string;
          nome: string;
          obra_id: string;
          tamanho: number;
          tipo_mime?: string | null;
          versao: number;
        };
        Update: {
          anexo_origem_id?: string | null;
          caminho?: string;
          created_at?: string;
          do_negocio?: boolean;
          empresa_id?: string;
          enviado_por?: string | null;
          id?: string;
          item_id?: string;
          nome?: string;
          obra_id?: string;
          tamanho?: number;
          tipo_mime?: string | null;
          versao?: number;
        };
        Relationships: [
          {
            foreignKeyName: "obra_engenharia_documentos_anexo_origem_id_fkey";
            columns: ["anexo_origem_id"];
            isOneToOne: false;
            referencedRelation: "anexos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "obra_engenharia_documentos_empresa_id_item_id_fkey";
            columns: ["empresa_id", "item_id"];
            isOneToOne: false;
            referencedRelation: "obra_engenharia_itens";
            referencedColumns: ["empresa_id", "id"];
          },
          {
            foreignKeyName: "obra_engenharia_documentos_empresa_id_obra_id_fkey";
            columns: ["empresa_id", "obra_id"];
            isOneToOne: false;
            referencedRelation: "obras";
            referencedColumns: ["empresa_id", "id"];
          },
        ];
      };
      obra_engenharia_enquadramento: {
        Row: {
          atualizado_em: string;
          atualizado_por: string | null;
          categoria: string | null;
          created_at: string;
          empresa_id: string;
          faixa_formulario: string | null;
          inversor_verificado: string | null;
          justificativa_ambiental: string | null;
          modalidade_scee: string | null;
          obra_id: string;
          obra_rede: string | null;
          potencia_inversores_kw: number | null;
          potencia_modulos_kwp: number | null;
          situacao_ambiental: string | null;
          tensao: string | null;
          tipo_instalacao: string | null;
          tipo_solicitacao: string | null;
          titularidade: string | null;
          zona: string | null;
        };
        ComputedFields: never;
        Insert: {
          atualizado_em?: string;
          atualizado_por?: string | null;
          categoria?: string | null;
          created_at?: string;
          empresa_id: string;
          faixa_formulario?: string | null;
          inversor_verificado?: string | null;
          justificativa_ambiental?: string | null;
          modalidade_scee?: string | null;
          obra_id: string;
          obra_rede?: string | null;
          potencia_inversores_kw?: number | null;
          potencia_modulos_kwp?: number | null;
          situacao_ambiental?: string | null;
          tensao?: string | null;
          tipo_instalacao?: string | null;
          tipo_solicitacao?: string | null;
          titularidade?: string | null;
          zona?: string | null;
        };
        Update: {
          atualizado_em?: string;
          atualizado_por?: string | null;
          categoria?: string | null;
          created_at?: string;
          empresa_id?: string;
          faixa_formulario?: string | null;
          inversor_verificado?: string | null;
          justificativa_ambiental?: string | null;
          modalidade_scee?: string | null;
          obra_id?: string;
          obra_rede?: string | null;
          potencia_inversores_kw?: number | null;
          potencia_modulos_kwp?: number | null;
          situacao_ambiental?: string | null;
          tensao?: string | null;
          tipo_instalacao?: string | null;
          tipo_solicitacao?: string | null;
          titularidade?: string | null;
          zona?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "obra_engenharia_enquadramento_empresa_id_obra_id_fkey";
            columns: ["empresa_id", "obra_id"];
            isOneToOne: false;
            referencedRelation: "obras";
            referencedColumns: ["empresa_id", "id"];
          },
        ];
      };
      obra_engenharia_exigencias: {
        Row: {
          categoria: string;
          created_at: string;
          descricao: string;
          empresa_id: string;
          evento_id: string;
          id: string;
          obra_id: string;
          prazo_interno: string | null;
          protocolo_id: string;
          resolvida_em: string | null;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          categoria: string;
          created_at?: string;
          descricao: string;
          empresa_id: string;
          evento_id: string;
          id?: string;
          obra_id: string;
          prazo_interno?: string | null;
          protocolo_id: string;
          resolvida_em?: string | null;
          status?: string;
        };
        Update: {
          categoria?: string;
          created_at?: string;
          descricao?: string;
          empresa_id?: string;
          evento_id?: string;
          id?: string;
          obra_id?: string;
          prazo_interno?: string | null;
          protocolo_id?: string;
          resolvida_em?: string | null;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "obra_engenharia_exigencias_empresa_id_evento_id_fkey";
            columns: ["empresa_id", "evento_id"];
            isOneToOne: false;
            referencedRelation: "obra_engenharia_protocolo_eventos";
            referencedColumns: ["empresa_id", "id"];
          },
          {
            foreignKeyName: "obra_engenharia_exigencias_empresa_id_obra_id_fkey";
            columns: ["empresa_id", "obra_id"];
            isOneToOne: false;
            referencedRelation: "obras";
            referencedColumns: ["empresa_id", "id"];
          },
          {
            foreignKeyName: "obra_engenharia_exigencias_empresa_id_protocolo_id_fkey";
            columns: ["empresa_id", "protocolo_id"];
            isOneToOne: false;
            referencedRelation: "obra_engenharia_protocolos";
            referencedColumns: ["empresa_id", "id"];
          },
        ];
      };
      obra_engenharia_itens: {
        Row: {
          atualizado_em: string | null;
          atualizado_por: string | null;
          created_at: string;
          descricao: string | null;
          empresa_id: string;
          grupo: string;
          id: string;
          modelo_id: string;
          motivo: string | null;
          obra_id: string;
          obrigatorio: boolean;
          ordem: number;
          pelo_enquadramento: boolean;
          status: string;
          titulo: string;
        };
        ComputedFields: never;
        Insert: {
          atualizado_em?: string | null;
          atualizado_por?: string | null;
          created_at?: string;
          descricao?: string | null;
          empresa_id: string;
          grupo: string;
          id?: string;
          modelo_id: string;
          motivo?: string | null;
          obra_id: string;
          obrigatorio: boolean;
          ordem: number;
          pelo_enquadramento?: boolean;
          status?: string;
          titulo: string;
        };
        Update: {
          atualizado_em?: string | null;
          atualizado_por?: string | null;
          created_at?: string;
          descricao?: string | null;
          empresa_id?: string;
          grupo?: string;
          id?: string;
          modelo_id?: string;
          motivo?: string | null;
          obra_id?: string;
          obrigatorio?: boolean;
          ordem?: number;
          pelo_enquadramento?: boolean;
          status?: string;
          titulo?: string;
        };
        Relationships: [
          {
            foreignKeyName: "obra_engenharia_itens_empresa_id_modelo_id_fkey";
            columns: ["empresa_id", "modelo_id"];
            isOneToOne: false;
            referencedRelation: "engenharia_checklist_modelo";
            referencedColumns: ["empresa_id", "id"];
          },
          {
            foreignKeyName: "obra_engenharia_itens_empresa_id_obra_id_fkey";
            columns: ["empresa_id", "obra_id"];
            isOneToOne: false;
            referencedRelation: "obras";
            referencedColumns: ["empresa_id", "id"];
          },
        ];
      };
      obra_engenharia_obra_rede: {
        Row: {
          atualizado_em: string;
          atualizado_por: string | null;
          concluida_em: string | null;
          created_at: string;
          documentos_enviados_em: string | null;
          empresa_id: string;
          obra_id: string;
          pagamento_em: string | null;
          prazo_dias: number | null;
        };
        ComputedFields: never;
        Insert: {
          atualizado_em?: string;
          atualizado_por?: string | null;
          concluida_em?: string | null;
          created_at?: string;
          documentos_enviados_em?: string | null;
          empresa_id: string;
          obra_id: string;
          pagamento_em?: string | null;
          prazo_dias?: number | null;
        };
        Update: {
          atualizado_em?: string;
          atualizado_por?: string | null;
          concluida_em?: string | null;
          created_at?: string;
          documentos_enviados_em?: string | null;
          empresa_id?: string;
          obra_id?: string;
          pagamento_em?: string | null;
          prazo_dias?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "obra_engenharia_obra_rede_atualizado_por_fkey";
            columns: ["atualizado_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "obra_engenharia_obra_rede_empresa_id_obra_id_fkey";
            columns: ["empresa_id", "obra_id"];
            isOneToOne: false;
            referencedRelation: "obras";
            referencedColumns: ["empresa_id", "id"];
          },
        ];
      };
      obra_engenharia_passo_registros: {
        Row: {
          acao: string;
          autor_membro_id: string | null;
          created_at: string;
          empresa_id: string;
          id: string;
          obra_id: string;
          observacao: string | null;
          passo: number;
        };
        ComputedFields: never;
        Insert: {
          acao: string;
          autor_membro_id?: string | null;
          created_at?: string;
          empresa_id: string;
          id?: string;
          obra_id: string;
          observacao?: string | null;
          passo: number;
        };
        Update: {
          acao?: string;
          autor_membro_id?: string | null;
          created_at?: string;
          empresa_id?: string;
          id?: string;
          obra_id?: string;
          observacao?: string | null;
          passo?: number;
        };
        Relationships: [
          {
            foreignKeyName: "obra_engenharia_passo_registros_empresa_id_obra_id_fkey";
            columns: ["empresa_id", "obra_id"];
            isOneToOne: false;
            referencedRelation: "obras";
            referencedColumns: ["empresa_id", "id"];
          },
        ];
      };
      obra_engenharia_protocolo_arquivos: {
        Row: {
          caminho: string;
          created_at: string;
          empresa_id: string;
          enviado_por: string | null;
          evento_id: string;
          id: string;
          nome: string;
          obra_id: string;
          tamanho: number;
          tipo_mime: string | null;
        };
        ComputedFields: never;
        Insert: {
          caminho: string;
          created_at?: string;
          empresa_id: string;
          enviado_por?: string | null;
          evento_id: string;
          id?: string;
          nome: string;
          obra_id: string;
          tamanho: number;
          tipo_mime?: string | null;
        };
        Update: {
          caminho?: string;
          created_at?: string;
          empresa_id?: string;
          enviado_por?: string | null;
          evento_id?: string;
          id?: string;
          nome?: string;
          obra_id?: string;
          tamanho?: number;
          tipo_mime?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "obra_engenharia_protocolo_arquivos_empresa_id_evento_id_fkey";
            columns: ["empresa_id", "evento_id"];
            isOneToOne: false;
            referencedRelation: "obra_engenharia_protocolo_eventos";
            referencedColumns: ["empresa_id", "id"];
          },
          {
            foreignKeyName: "obra_engenharia_protocolo_arquivos_empresa_id_obra_id_fkey";
            columns: ["empresa_id", "obra_id"];
            isOneToOne: false;
            referencedRelation: "obras";
            referencedColumns: ["empresa_id", "id"];
          },
        ];
      };
      obra_engenharia_protocolo_documentos: {
        Row: {
          documento_id: string;
          empresa_id: string;
          evento_id: string;
        };
        ComputedFields: never;
        Insert: {
          documento_id: string;
          empresa_id: string;
          evento_id: string;
        };
        Update: {
          documento_id?: string;
          empresa_id?: string;
          evento_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "obra_engenharia_protocolo_documentos_documento_id_fkey";
            columns: ["documento_id"];
            isOneToOne: false;
            referencedRelation: "obra_engenharia_documentos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "obra_engenharia_protocolo_documentos_empresa_id_evento_id_fkey";
            columns: ["empresa_id", "evento_id"];
            isOneToOne: false;
            referencedRelation: "obra_engenharia_protocolo_eventos";
            referencedColumns: ["empresa_id", "id"];
          },
        ];
      };
      obra_engenharia_protocolo_eventos: {
        Row: {
          autor_membro_id: string | null;
          created_at: string;
          descricao: string | null;
          empresa_id: string;
          id: string;
          obra_id: string;
          ocorrido_em: string;
          protocolo_id: string;
          status_de: string | null;
          status_para: string;
          tipo: string;
        };
        ComputedFields: never;
        Insert: {
          autor_membro_id?: string | null;
          created_at?: string;
          descricao?: string | null;
          empresa_id: string;
          id?: string;
          obra_id: string;
          ocorrido_em: string;
          protocolo_id: string;
          status_de?: string | null;
          status_para: string;
          tipo: string;
        };
        Update: {
          autor_membro_id?: string | null;
          created_at?: string;
          descricao?: string | null;
          empresa_id?: string;
          id?: string;
          obra_id?: string;
          ocorrido_em?: string;
          protocolo_id?: string;
          status_de?: string | null;
          status_para?: string;
          tipo?: string;
        };
        Relationships: [
          {
            foreignKeyName: "obra_engenharia_protocolo_eventos_empresa_id_obra_id_fkey";
            columns: ["empresa_id", "obra_id"];
            isOneToOne: false;
            referencedRelation: "obras";
            referencedColumns: ["empresa_id", "id"];
          },
          {
            foreignKeyName: "obra_engenharia_protocolo_eventos_empresa_id_protocolo_id_fkey";
            columns: ["empresa_id", "protocolo_id"];
            isOneToOne: false;
            referencedRelation: "obra_engenharia_protocolos";
            referencedColumns: ["empresa_id", "id"];
          },
        ];
      };
      obra_engenharia_protocolos: {
        Row: {
          canal: string;
          created_at: string;
          distribuidora: string;
          empresa_id: string;
          id: string;
          numero: string;
          obra_id: string;
          observacao: string | null;
          protocolado_em: string;
          registrado_por: string | null;
          status: string;
          tipo_solicitacao: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          canal: string;
          created_at?: string;
          distribuidora: string;
          empresa_id: string;
          id?: string;
          numero: string;
          obra_id: string;
          observacao?: string | null;
          protocolado_em: string;
          registrado_por?: string | null;
          status?: string;
          tipo_solicitacao: string;
          updated_at?: string;
        };
        Update: {
          canal?: string;
          created_at?: string;
          distribuidora?: string;
          empresa_id?: string;
          id?: string;
          numero?: string;
          obra_id?: string;
          observacao?: string | null;
          protocolado_em?: string;
          registrado_por?: string | null;
          status?: string;
          tipo_solicitacao?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "obra_engenharia_protocolos_empresa_id_obra_id_fkey";
            columns: ["empresa_id", "obra_id"];
            isOneToOne: false;
            referencedRelation: "obras";
            referencedColumns: ["empresa_id", "id"];
          },
        ];
      };
      obra_engenharia_vistoria_arquivos: {
        Row: {
          caminho: string;
          created_at: string;
          empresa_id: string;
          enviado_por: string | null;
          evento_id: string;
          id: string;
          nome: string;
          obra_id: string;
          tamanho: number;
          tipo_mime: string | null;
        };
        ComputedFields: never;
        Insert: {
          caminho: string;
          created_at?: string;
          empresa_id: string;
          enviado_por?: string | null;
          evento_id: string;
          id?: string;
          nome: string;
          obra_id: string;
          tamanho: number;
          tipo_mime?: string | null;
        };
        Update: {
          caminho?: string;
          created_at?: string;
          empresa_id?: string;
          enviado_por?: string | null;
          evento_id?: string;
          id?: string;
          nome?: string;
          obra_id?: string;
          tamanho?: number;
          tipo_mime?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "obra_engenharia_vistoria_arquivos_empresa_id_evento_id_fkey";
            columns: ["empresa_id", "evento_id"];
            isOneToOne: false;
            referencedRelation: "obra_engenharia_vistoria_eventos";
            referencedColumns: ["empresa_id", "id"];
          },
          {
            foreignKeyName: "obra_engenharia_vistoria_arquivos_empresa_id_obra_id_fkey";
            columns: ["empresa_id", "obra_id"];
            isOneToOne: false;
            referencedRelation: "obras";
            referencedColumns: ["empresa_id", "id"];
          },
        ];
      };
      obra_engenharia_vistoria_eventos: {
        Row: {
          autor_membro_id: string | null;
          created_at: string;
          descricao: string | null;
          empresa_id: string;
          id: string;
          obra_id: string;
          ocorrido_em: string;
          status_de: string | null;
          status_para: string;
          tipo: string;
          vistoria_id: string;
        };
        ComputedFields: never;
        Insert: {
          autor_membro_id?: string | null;
          created_at?: string;
          descricao?: string | null;
          empresa_id: string;
          id?: string;
          obra_id: string;
          ocorrido_em: string;
          status_de?: string | null;
          status_para: string;
          tipo: string;
          vistoria_id: string;
        };
        Update: {
          autor_membro_id?: string | null;
          created_at?: string;
          descricao?: string | null;
          empresa_id?: string;
          id?: string;
          obra_id?: string;
          ocorrido_em?: string;
          status_de?: string | null;
          status_para?: string;
          tipo?: string;
          vistoria_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "obra_engenharia_vistoria_eventos_empresa_id_obra_id_fkey";
            columns: ["empresa_id", "obra_id"];
            isOneToOne: false;
            referencedRelation: "obras";
            referencedColumns: ["empresa_id", "id"];
          },
          {
            foreignKeyName: "obra_engenharia_vistoria_eventos_empresa_id_vistoria_id_fkey";
            columns: ["empresa_id", "vistoria_id"];
            isOneToOne: false;
            referencedRelation: "obra_engenharia_vistorias";
            referencedColumns: ["empresa_id", "id"];
          },
        ];
      };
      obra_engenharia_vistorias: {
        Row: {
          agendada_para: string | null;
          conexao_confirmada_em: string | null;
          created_at: string;
          empresa_id: string;
          id: string;
          medidor_adequado_em: string | null;
          numero: string | null;
          obra_id: string;
          realizada_em: string | null;
          registrado_por: string | null;
          solicitada_em: string;
          status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          agendada_para?: string | null;
          conexao_confirmada_em?: string | null;
          created_at?: string;
          empresa_id: string;
          id?: string;
          medidor_adequado_em?: string | null;
          numero?: string | null;
          obra_id: string;
          realizada_em?: string | null;
          registrado_por?: string | null;
          solicitada_em: string;
          status?: string;
          updated_at?: string;
        };
        Update: {
          agendada_para?: string | null;
          conexao_confirmada_em?: string | null;
          created_at?: string;
          empresa_id?: string;
          id?: string;
          medidor_adequado_em?: string | null;
          numero?: string | null;
          obra_id?: string;
          realizada_em?: string | null;
          registrado_por?: string | null;
          solicitada_em?: string;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "obra_engenharia_vistorias_empresa_id_obra_id_fkey";
            columns: ["empresa_id", "obra_id"];
            isOneToOne: false;
            referencedRelation: "obras";
            referencedColumns: ["empresa_id", "id"];
          },
        ];
      };
      obra_escalonamentos: {
        Row: {
          aberto_em: string;
          aberto_por: string | null;
          empresa_id: string;
          fechado_em: string | null;
          fechado_por: string | null;
          id: string;
          obra_id: string;
          resolucao: string | null;
          titulo: string;
          valor: number | null;
        };
        ComputedFields: never;
        Insert: {
          aberto_em?: string;
          aberto_por?: string | null;
          empresa_id: string;
          fechado_em?: string | null;
          fechado_por?: string | null;
          id?: string;
          obra_id: string;
          resolucao?: string | null;
          titulo: string;
          valor?: number | null;
        };
        Update: {
          aberto_em?: string;
          aberto_por?: string | null;
          empresa_id?: string;
          fechado_em?: string | null;
          fechado_por?: string | null;
          id?: string;
          obra_id?: string;
          resolucao?: string | null;
          titulo?: string;
          valor?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "obra_escalonamentos_empresa_id_obra_id_fkey";
            columns: ["empresa_id", "obra_id"];
            isOneToOne: false;
            referencedRelation: "obras";
            referencedColumns: ["empresa_id", "id"];
          },
        ];
      };
      obra_fixacao: {
        Row: {
          created_at: string;
          empresa_id: string;
          fixacao_id: string;
          obra_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          empresa_id: string;
          fixacao_id: string;
          obra_id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          empresa_id?: string;
          fixacao_id?: string;
          obra_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "obra_fixacao_empresa_id_fixacao_id_fkey";
            columns: ["empresa_id", "fixacao_id"];
            isOneToOne: false;
            referencedRelation: "fixacoes_telhado";
            referencedColumns: ["empresa_id", "id"];
          },
          {
            foreignKeyName: "obra_fixacao_empresa_id_obra_id_fkey";
            columns: ["empresa_id", "obra_id"];
            isOneToOne: false;
            referencedRelation: "obras";
            referencedColumns: ["empresa_id", "id"];
          },
        ];
      };
      obra_fluxos: {
        Row: {
          aguardando: Database["public"]["Enums"]["aguardando_obra"] | null;
          aguardando_desde: string | null;
          concluido_em: string | null;
          created_at: string;
          empresa_id: string;
          iniciado_em: string | null;
          obra_id: string;
          parado: boolean;
          parado_motivo: string | null;
          setor: Database["public"]["Enums"]["setor_obra"];
          status: string;
          status_desde: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          aguardando?: Database["public"]["Enums"]["aguardando_obra"] | null;
          aguardando_desde?: string | null;
          concluido_em?: string | null;
          created_at?: string;
          empresa_id: string;
          iniciado_em?: string | null;
          obra_id: string;
          parado?: boolean;
          parado_motivo?: string | null;
          setor: Database["public"]["Enums"]["setor_obra"];
          status: string;
          status_desde?: string;
          updated_at?: string;
        };
        Update: {
          aguardando?: Database["public"]["Enums"]["aguardando_obra"] | null;
          aguardando_desde?: string | null;
          concluido_em?: string | null;
          created_at?: string;
          empresa_id?: string;
          iniciado_em?: string | null;
          obra_id?: string;
          parado?: boolean;
          parado_motivo?: string | null;
          setor?: Database["public"]["Enums"]["setor_obra"];
          status?: string;
          status_desde?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "obra_fluxos_empresa_id_obra_id_fkey";
            columns: ["empresa_id", "obra_id"];
            isOneToOne: false;
            referencedRelation: "obras";
            referencedColumns: ["empresa_id", "id"];
          },
        ];
      };
      obra_historico: {
        Row: {
          autor_contexto: Json | null;
          autor_membro_id: string | null;
          autor_user_id: string | null;
          created_at: string;
          dados: NonNullable<Json>;
          empresa_id: string;
          id: number;
          obra_id: string;
          setor: Database["public"]["Enums"]["setor_obra"] | null;
          tipo: string;
        };
        ComputedFields: never;
        Insert: {
          autor_contexto?: Json | null;
          autor_membro_id?: string | null;
          autor_user_id?: string | null;
          created_at?: string;
          dados?: NonNullable<Json>;
          empresa_id: string;
          id?: never;
          obra_id: string;
          setor?: Database["public"]["Enums"]["setor_obra"] | null;
          tipo: string;
        };
        Update: {
          autor_contexto?: Json | null;
          autor_membro_id?: string | null;
          autor_user_id?: string | null;
          created_at?: string;
          dados?: NonNullable<Json>;
          empresa_id?: string;
          id?: never;
          obra_id?: string;
          setor?: Database["public"]["Enums"]["setor_obra"] | null;
          tipo?: string;
        };
        Relationships: [
          {
            foreignKeyName: "obra_historico_empresa_id_obra_id_fkey";
            columns: ["empresa_id", "obra_id"];
            isOneToOne: false;
            referencedRelation: "obras";
            referencedColumns: ["empresa_id", "id"];
          },
        ];
      };
      obra_instalacoes: {
        Row: {
          agendado_por: string | null;
          created_at: string;
          empresa_id: string;
          equipe_id: string | null;
          equipe_nome: string;
          equipe_telefone: string | null;
          inicio: string;
          obra_id: string;
          observacao: string | null;
          termino: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          agendado_por?: string | null;
          created_at?: string;
          empresa_id: string;
          equipe_id?: string | null;
          equipe_nome: string;
          equipe_telefone?: string | null;
          inicio: string;
          obra_id: string;
          observacao?: string | null;
          termino: string;
          updated_at?: string;
        };
        Update: {
          agendado_por?: string | null;
          created_at?: string;
          empresa_id?: string;
          equipe_id?: string | null;
          equipe_nome?: string;
          equipe_telefone?: string | null;
          inicio?: string;
          obra_id?: string;
          observacao?: string | null;
          termino?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "obra_instalacoes_agendado_por_fkey";
            columns: ["agendado_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "obra_instalacoes_empresa_id_equipe_id_fkey";
            columns: ["empresa_id", "equipe_id"];
            isOneToOne: false;
            referencedRelation: "equipes_instalacao";
            referencedColumns: ["empresa_id", "id"];
          },
          {
            foreignKeyName: "obra_instalacoes_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "obra_instalacoes_empresa_id_obra_id_fkey";
            columns: ["empresa_id", "obra_id"];
            isOneToOne: false;
            referencedRelation: "obras";
            referencedColumns: ["empresa_id", "id"];
          },
        ];
      };
      obra_justificativas_atraso: {
        Row: {
          cobrado_em: string | null;
          created_at: string;
          empresa_id: string;
          etapa: string;
          id: string;
          obra_id: string;
          pedido_a: string;
          pedido_em: string;
          pedido_por: string | null;
          prazo: string;
          respondido_em: string | null;
          respondido_por: string | null;
          texto: string | null;
        };
        ComputedFields: never;
        Insert: {
          cobrado_em?: string | null;
          created_at?: string;
          empresa_id: string;
          etapa: string;
          id?: string;
          obra_id: string;
          pedido_a: string;
          pedido_em?: string;
          pedido_por?: string | null;
          prazo: string;
          respondido_em?: string | null;
          respondido_por?: string | null;
          texto?: string | null;
        };
        Update: {
          cobrado_em?: string | null;
          created_at?: string;
          empresa_id?: string;
          etapa?: string;
          id?: string;
          obra_id?: string;
          pedido_a?: string;
          pedido_em?: string;
          pedido_por?: string | null;
          prazo?: string;
          respondido_em?: string | null;
          respondido_por?: string | null;
          texto?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "obra_justificativas_atraso_empresa_id_obra_id_fkey";
            columns: ["empresa_id", "obra_id"];
            isOneToOne: false;
            referencedRelation: "obras";
            referencedColumns: ["empresa_id", "id"];
          },
        ];
      };
      obra_marcos: {
        Row: {
          concluido_em: string | null;
          concluido_por_membro_id: string | null;
          created_at: string;
          empresa_id: string;
          marco: Database["public"]["Enums"]["marco_obra"];
          motivo: string | null;
          obra_id: string;
          status: Database["public"]["Enums"]["status_marco_obra"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          concluido_em?: string | null;
          concluido_por_membro_id?: string | null;
          created_at?: string;
          empresa_id: string;
          marco: Database["public"]["Enums"]["marco_obra"];
          motivo?: string | null;
          obra_id: string;
          status?: Database["public"]["Enums"]["status_marco_obra"];
          updated_at?: string;
        };
        Update: {
          concluido_em?: string | null;
          concluido_por_membro_id?: string | null;
          created_at?: string;
          empresa_id?: string;
          marco?: Database["public"]["Enums"]["marco_obra"];
          motivo?: string | null;
          obra_id?: string;
          status?: Database["public"]["Enums"]["status_marco_obra"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "obra_marcos_empresa_id_obra_id_fkey";
            columns: ["empresa_id", "obra_id"];
            isOneToOne: false;
            referencedRelation: "obras";
            referencedColumns: ["empresa_id", "id"];
          },
        ];
      };
      obra_nf_cliente: {
        Row: {
          anexada_em: string;
          anexada_por: string | null;
          caminho: string;
          empresa_id: string;
          nome: string;
          obra_id: string;
        };
        ComputedFields: never;
        Insert: {
          anexada_em?: string;
          anexada_por?: string | null;
          caminho: string;
          empresa_id: string;
          nome: string;
          obra_id: string;
        };
        Update: {
          anexada_em?: string;
          anexada_por?: string | null;
          caminho?: string;
          empresa_id?: string;
          nome?: string;
          obra_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "obra_nf_cliente_empresa_id_obra_id_fkey";
            columns: ["empresa_id", "obra_id"];
            isOneToOne: false;
            referencedRelation: "obras";
            referencedColumns: ["empresa_id", "id"];
          },
        ];
      };
      obra_orcamento: {
        Row: {
          categoria: string;
          empresa_id: string;
          obra_id: string;
          planejado: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          categoria: string;
          empresa_id: string;
          obra_id: string;
          planejado: number;
          updated_at?: string;
        };
        Update: {
          categoria?: string;
          empresa_id?: string;
          obra_id?: string;
          planejado?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "obra_orcamento_empresa_id_obra_id_fkey";
            columns: ["empresa_id", "obra_id"];
            isOneToOne: false;
            referencedRelation: "obras";
            referencedColumns: ["empresa_id", "id"];
          },
        ];
      };
      obra_participantes: {
        Row: {
          created_at: string;
          criado_por_user_id: string | null;
          empresa_id: string;
          fim: string | null;
          funcao: Database["public"]["Enums"]["funcao_participante_obra"];
          id: string;
          inicio: string;
          membro_id: string;
          obra_id: string;
          principal: boolean;
          setor: Database["public"]["Enums"]["setor_obra"];
          substitui_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          criado_por_user_id?: string | null;
          empresa_id: string;
          fim?: string | null;
          funcao: Database["public"]["Enums"]["funcao_participante_obra"];
          id?: string;
          inicio?: string;
          membro_id: string;
          obra_id: string;
          principal?: boolean;
          setor: Database["public"]["Enums"]["setor_obra"];
          substitui_id?: string | null;
        };
        Update: {
          created_at?: string;
          criado_por_user_id?: string | null;
          empresa_id?: string;
          fim?: string | null;
          funcao?: Database["public"]["Enums"]["funcao_participante_obra"];
          id?: string;
          inicio?: string;
          membro_id?: string;
          obra_id?: string;
          principal?: boolean;
          setor?: Database["public"]["Enums"]["setor_obra"];
          substitui_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "obra_participantes_empresa_id_membro_id_fkey";
            columns: ["empresa_id", "membro_id"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["empresa_id", "id"];
          },
          {
            foreignKeyName: "obra_participantes_empresa_id_obra_id_fkey";
            columns: ["empresa_id", "obra_id"];
            isOneToOne: false;
            referencedRelation: "obras";
            referencedColumns: ["empresa_id", "id"];
          },
          {
            foreignKeyName: "obra_participantes_substitui_id_obra_id_empresa_id_setor_fkey";
            columns: ["substitui_id", "obra_id", "empresa_id", "setor"];
            isOneToOne: false;
            referencedRelation: "obra_participantes";
            referencedColumns: ["id", "obra_id", "empresa_id", "setor"];
          },
        ];
      };
      obra_prazos_etapas: {
        Row: {
          chave: string;
          dias_uteis: number;
          empresa_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          chave: string;
          dias_uteis: number;
          empresa_id: string;
          updated_at?: string;
        };
        Update: {
          chave?: string;
          dias_uteis?: number;
          empresa_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "obra_prazos_etapas_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      obras: {
        Row: {
          alerta_pagamento_estornado_em: string | null;
          cancelada_em: string | null;
          cancelamento_motivo: string | null;
          cidade: string | null;
          cliente_nome: string;
          concessionaria_id: string | null;
          confirmacao_pagamento_id: string;
          contrato_id: string;
          created_at: string;
          empresa_id: string;
          entrega_contratada: string;
          entrega_material_prevista: string | null;
          id: string;
          link_cliente: string | null;
          negocio_id: string;
          numero: number;
          pausa_motivo: string | null;
          pausada_em: string | null;
          potencia_kwp: number | null;
          sdr_id: string | null;
          snapshot: NonNullable<Json>;
          snapshot_versao: number;
          tipo_ligacao: Database["public"]["Enums"]["tipo_ligacao"] | null;
          uf: string | null;
          unidade_consumidora: string | null;
          updated_at: string;
          venda_alterada_em: string | null;
          vendedor_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          alerta_pagamento_estornado_em?: string | null;
          cancelada_em?: string | null;
          cancelamento_motivo?: string | null;
          cidade?: string | null;
          cliente_nome: string;
          concessionaria_id?: string | null;
          confirmacao_pagamento_id: string;
          contrato_id: string;
          created_at?: string;
          empresa_id: string;
          entrega_contratada: string;
          entrega_material_prevista?: string | null;
          id?: string;
          link_cliente?: string | null;
          negocio_id: string;
          numero: number;
          pausa_motivo?: string | null;
          pausada_em?: string | null;
          potencia_kwp?: number | null;
          sdr_id?: string | null;
          snapshot: NonNullable<Json>;
          snapshot_versao?: number;
          tipo_ligacao?: Database["public"]["Enums"]["tipo_ligacao"] | null;
          uf?: string | null;
          unidade_consumidora?: string | null;
          updated_at?: string;
          venda_alterada_em?: string | null;
          vendedor_id?: string | null;
        };
        Update: {
          alerta_pagamento_estornado_em?: string | null;
          cancelada_em?: string | null;
          cancelamento_motivo?: string | null;
          cidade?: string | null;
          cliente_nome?: string;
          concessionaria_id?: string | null;
          confirmacao_pagamento_id?: string;
          contrato_id?: string;
          created_at?: string;
          empresa_id?: string;
          entrega_contratada?: string;
          entrega_material_prevista?: string | null;
          id?: string;
          link_cliente?: string | null;
          negocio_id?: string;
          numero?: number;
          pausa_motivo?: string | null;
          pausada_em?: string | null;
          potencia_kwp?: number | null;
          sdr_id?: string | null;
          snapshot?: NonNullable<Json>;
          snapshot_versao?: number;
          tipo_ligacao?: Database["public"]["Enums"]["tipo_ligacao"] | null;
          uf?: string | null;
          unidade_consumidora?: string | null;
          updated_at?: string;
          venda_alterada_em?: string | null;
          vendedor_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "obras_concessionaria_fk";
            columns: ["empresa_id", "concessionaria_id"];
            isOneToOne: false;
            referencedRelation: "concessionarias";
            referencedColumns: ["empresa_id", "id"];
          },
          {
            foreignKeyName: "obras_confirmacao_pagamento_id_fkey";
            columns: ["confirmacao_pagamento_id"];
            isOneToOne: false;
            referencedRelation: "confirmacoes_pagamento";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "obras_contrato_id_fkey";
            columns: ["contrato_id"];
            isOneToOne: false;
            referencedRelation: "contratos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "obras_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "obras_negocio_id_fkey";
            columns: ["negocio_id"];
            isOneToOne: true;
            referencedRelation: "negocios";
            referencedColumns: ["id"];
          },
        ];
      };
      origens: {
        Row: {
          ativa: boolean;
          cor: string | null;
          created_at: string;
          empresa_id: string;
          id: string;
          nome: string;
          prazo_auto_aprovacao_minutos: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          ativa?: boolean;
          cor?: string | null;
          created_at?: string;
          empresa_id: string;
          id?: string;
          nome: string;
          prazo_auto_aprovacao_minutos?: number;
          updated_at?: string;
        };
        Update: {
          ativa?: boolean;
          cor?: string | null;
          created_at?: string;
          empresa_id?: string;
          id?: string;
          nome?: string;
          prazo_auto_aprovacao_minutos?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "origens_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      parametros_calculadora: {
        Row: {
          comissao_percentual: number;
          curva_geracao_mensal: number[] | null;
          custo_engenharia: number;
          custo_frete: number;
          custo_instalacao_por_modulo: number;
          custo_material_ca_por_kwp: number;
          disponibilidade_bi_kwh: number;
          disponibilidade_mono_kwh: number;
          disponibilidade_tri_kwh: number;
          empresa_id: string;
          folga_dimensionamento: number;
          icms: number;
          percentual_fio_b: number;
          pis_cofins: number;
          produtividade_confirmada_em: string | null;
          produtividade_confirmada_fonte: string | null;
          produtividade_confirmada_por: string | null;
          produtividade_confirmada_responsavel: string | null;
          produtividade_confirmada_valor: number | null;
          produtividade_kwh_kwp_mes: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          comissao_percentual?: number;
          curva_geracao_mensal?: number[] | null;
          custo_engenharia?: number;
          custo_frete?: number;
          custo_instalacao_por_modulo?: number;
          custo_material_ca_por_kwp?: number;
          disponibilidade_bi_kwh?: number;
          disponibilidade_mono_kwh?: number;
          disponibilidade_tri_kwh?: number;
          empresa_id: string;
          folga_dimensionamento?: number;
          icms?: number;
          percentual_fio_b?: number;
          pis_cofins?: number;
          produtividade_confirmada_em?: string | null;
          produtividade_confirmada_fonte?: string | null;
          produtividade_confirmada_por?: string | null;
          produtividade_confirmada_responsavel?: string | null;
          produtividade_confirmada_valor?: number | null;
          produtividade_kwh_kwp_mes?: number;
          updated_at?: string;
        };
        Update: {
          comissao_percentual?: number;
          curva_geracao_mensal?: number[] | null;
          custo_engenharia?: number;
          custo_frete?: number;
          custo_instalacao_por_modulo?: number;
          custo_material_ca_por_kwp?: number;
          disponibilidade_bi_kwh?: number;
          disponibilidade_mono_kwh?: number;
          disponibilidade_tri_kwh?: number;
          empresa_id?: string;
          folga_dimensionamento?: number;
          icms?: number;
          percentual_fio_b?: number;
          pis_cofins?: number;
          produtividade_confirmada_em?: string | null;
          produtividade_confirmada_fonte?: string | null;
          produtividade_confirmada_por?: string | null;
          produtividade_confirmada_responsavel?: string | null;
          produtividade_confirmada_valor?: number | null;
          produtividade_kwh_kwp_mes?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "parametros_calculadora_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: true;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "parametros_calculadora_produtividade_confirmada_por_fkey";
            columns: ["produtividade_confirmada_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
        ];
      };
      perfis: {
        Row: {
          avatar_caminho: string | null;
          created_at: string;
          email: string;
          id: string;
          nome: string;
          telefone: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_caminho?: string | null;
          created_at?: string;
          email: string;
          id: string;
          nome?: string;
          telefone?: string | null;
          updated_at?: string;
        };
        Update: {
          avatar_caminho?: string | null;
          created_at?: string;
          email?: string;
          id?: string;
          nome?: string;
          telefone?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      planos_comissao: {
        Row: {
          created_at: string;
          criado_por: string | null;
          empresa_id: string;
          faixas: NonNullable<Json>;
          id: string;
          membro_id: string;
          meta_ote: number | null;
          salario_base: number | null;
          tipo_calculo: Database["public"]["Enums"]["tipo_calculo_comissao"];
          updated_at: string;
          vigencia_inicio: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          criado_por?: string | null;
          empresa_id: string;
          faixas?: NonNullable<Json>;
          id?: string;
          membro_id: string;
          meta_ote?: number | null;
          salario_base?: number | null;
          tipo_calculo?: Database["public"]["Enums"]["tipo_calculo_comissao"];
          updated_at?: string;
          vigencia_inicio: string;
        };
        Update: {
          created_at?: string;
          criado_por?: string | null;
          empresa_id?: string;
          faixas?: NonNullable<Json>;
          id?: string;
          membro_id?: string;
          meta_ote?: number | null;
          salario_base?: number | null;
          tipo_calculo?: Database["public"]["Enums"]["tipo_calculo_comissao"];
          updated_at?: string;
          vigencia_inicio?: string;
        };
        Relationships: [
          {
            foreignKeyName: "planos_comissao_criado_por_fkey";
            columns: ["criado_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "planos_comissao_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "planos_comissao_membro_id_fkey";
            columns: ["membro_id"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
        ];
      };
      planos_empresa: {
        Row: {
          atualizado_por: string | null;
          created_at: string;
          dia_vencimento: number | null;
          empresa_id: string;
          limite_usuarios: number | null;
          modelo_cobranca: Database["public"]["Enums"]["modelo_cobranca"] | null;
          produto: Database["public"]["Enums"]["produto_plano"];
          tipo: Database["public"]["Enums"]["tipo_plano"];
          updated_at: string;
          valor_fixo: number | null;
          valor_por_usuario: number | null;
        };
        ComputedFields: never;
        Insert: {
          atualizado_por?: string | null;
          created_at?: string;
          dia_vencimento?: number | null;
          empresa_id: string;
          limite_usuarios?: number | null;
          modelo_cobranca?: Database["public"]["Enums"]["modelo_cobranca"] | null;
          produto?: Database["public"]["Enums"]["produto_plano"];
          tipo?: Database["public"]["Enums"]["tipo_plano"];
          updated_at?: string;
          valor_fixo?: number | null;
          valor_por_usuario?: number | null;
        };
        Update: {
          atualizado_por?: string | null;
          created_at?: string;
          dia_vencimento?: number | null;
          empresa_id?: string;
          limite_usuarios?: number | null;
          modelo_cobranca?: Database["public"]["Enums"]["modelo_cobranca"] | null;
          produto?: Database["public"]["Enums"]["produto_plano"];
          tipo?: Database["public"]["Enums"]["tipo_plano"];
          updated_at?: string;
          valor_fixo?: number | null;
          valor_por_usuario?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "planos_empresa_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: true;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      plataforma_admins: {
        Row: {
          created_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      point_ledger: {
        Row: {
          condicao_avaliada: Json | null;
          created_at: string;
          descricao: string;
          empresa_id: string;
          estornado: boolean;
          estornado_em: string | null;
          estornado_por: string | null;
          evento_id: number | null;
          id: string;
          membro_id: string;
          moedas: number;
          profile_at_event: Database["public"]["Enums"]["perfil_gamificacao"] | null;
          referencia_id: string | null;
          referencia_tipo: string | null;
          regra_id: string | null;
          xp: number;
        };
        ComputedFields: never;
        Insert: {
          condicao_avaliada?: Json | null;
          created_at?: string;
          descricao?: string;
          empresa_id: string;
          estornado?: boolean;
          estornado_em?: string | null;
          estornado_por?: string | null;
          evento_id?: number | null;
          id?: string;
          membro_id: string;
          moedas?: number;
          profile_at_event?: Database["public"]["Enums"]["perfil_gamificacao"] | null;
          referencia_id?: string | null;
          referencia_tipo?: string | null;
          regra_id?: string | null;
          xp?: number;
        };
        Update: {
          condicao_avaliada?: Json | null;
          created_at?: string;
          descricao?: string;
          empresa_id?: string;
          estornado?: boolean;
          estornado_em?: string | null;
          estornado_por?: string | null;
          evento_id?: number | null;
          id?: string;
          membro_id?: string;
          moedas?: number;
          profile_at_event?: Database["public"]["Enums"]["perfil_gamificacao"] | null;
          referencia_id?: string | null;
          referencia_tipo?: string | null;
          regra_id?: string | null;
          xp?: number;
        };
        Relationships: [
          {
            foreignKeyName: "point_ledger_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "point_ledger_estornado_por_fkey";
            columns: ["estornado_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "point_ledger_evento_id_fkey";
            columns: ["evento_id"];
            isOneToOne: false;
            referencedRelation: "eventos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "point_ledger_membro_id_fkey";
            columns: ["membro_id"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "point_ledger_regra_id_fkey";
            columns: ["regra_id"];
            isOneToOne: false;
            referencedRelation: "gamification_rules";
            referencedColumns: ["id"];
          },
        ];
      };
      preferencias_resumo_email: {
        Row: {
          empresa_id: string;
          ligado: boolean;
          membro_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          empresa_id: string;
          ligado?: boolean;
          membro_id: string;
          updated_at?: string;
        };
        Update: {
          empresa_id?: string;
          ligado?: boolean;
          membro_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "preferencias_resumo_email_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "preferencias_resumo_email_empresa_id_membro_id_fkey";
            columns: ["empresa_id", "membro_id"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["empresa_id", "id"];
          },
        ];
      };
      proposta_identidades: {
        Row: {
          atualizado_por: string | null;
          cor_destaque: string | null;
          cor_primaria: string | null;
          created_at: string;
          empresa_id: string;
          foto_capa_url: string | null;
          id: string;
          logo_escuro_url: string | null;
          logo_url: string | null;
          nome_exibicao: string | null;
          rodape_texto: string | null;
          updated_at: string;
          whatsapp: string | null;
        };
        ComputedFields: never;
        Insert: {
          atualizado_por?: string | null;
          cor_destaque?: string | null;
          cor_primaria?: string | null;
          created_at?: string;
          empresa_id: string;
          foto_capa_url?: string | null;
          id?: string;
          logo_escuro_url?: string | null;
          logo_url?: string | null;
          nome_exibicao?: string | null;
          rodape_texto?: string | null;
          updated_at?: string;
          whatsapp?: string | null;
        };
        Update: {
          atualizado_por?: string | null;
          cor_destaque?: string | null;
          cor_primaria?: string | null;
          created_at?: string;
          empresa_id?: string;
          foto_capa_url?: string | null;
          id?: string;
          logo_escuro_url?: string | null;
          logo_url?: string | null;
          nome_exibicao?: string | null;
          rodape_texto?: string | null;
          updated_at?: string;
          whatsapp?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "proposta_identidades_atualizado_por_fkey";
            columns: ["atualizado_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "proposta_identidades_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: true;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      proposta_modelo_blocos: {
        Row: {
          ativo: boolean;
          config: NonNullable<Json>;
          created_at: string;
          id: string;
          modelo_id: string;
          ordem: number;
          quebra_pagina: Database["public"]["Enums"]["proposta_bloco_quebra"];
          tipo: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          ativo?: boolean;
          config?: NonNullable<Json>;
          created_at?: string;
          id?: string;
          modelo_id: string;
          ordem?: number;
          quebra_pagina?: Database["public"]["Enums"]["proposta_bloco_quebra"];
          tipo: string;
          updated_at?: string;
        };
        Update: {
          ativo?: boolean;
          config?: NonNullable<Json>;
          created_at?: string;
          id?: string;
          modelo_id?: string;
          ordem?: number;
          quebra_pagina?: Database["public"]["Enums"]["proposta_bloco_quebra"];
          tipo?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "proposta_modelo_blocos_modelo_id_fkey";
            columns: ["modelo_id"];
            isOneToOne: false;
            referencedRelation: "proposta_modelos";
            referencedColumns: ["id"];
          },
        ];
      };
      proposta_modelos: {
        Row: {
          atualizado_por: string | null;
          capa_variante: Database["public"]["Enums"]["proposta_modelo_capa"];
          created_at: string;
          criado_por: string | null;
          descricao: string | null;
          empresa_id: string;
          id: string;
          nome: string;
          padrao: boolean;
          revisao: number;
          status: Database["public"]["Enums"]["proposta_modelo_status"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          atualizado_por?: string | null;
          capa_variante?: Database["public"]["Enums"]["proposta_modelo_capa"];
          created_at?: string;
          criado_por?: string | null;
          descricao?: string | null;
          empresa_id: string;
          id?: string;
          nome: string;
          padrao?: boolean;
          revisao?: number;
          status?: Database["public"]["Enums"]["proposta_modelo_status"];
          updated_at?: string;
        };
        Update: {
          atualizado_por?: string | null;
          capa_variante?: Database["public"]["Enums"]["proposta_modelo_capa"];
          created_at?: string;
          criado_por?: string | null;
          descricao?: string | null;
          empresa_id?: string;
          id?: string;
          nome?: string;
          padrao?: boolean;
          revisao?: number;
          status?: Database["public"]["Enums"]["proposta_modelo_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "proposta_modelos_atualizado_por_fkey";
            columns: ["atualizado_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "proposta_modelos_criado_por_fkey";
            columns: ["criado_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "proposta_modelos_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      proposta_preferencias: {
        Row: {
          atualizado_por: string | null;
          created_at: string;
          empresa_id: string;
          id: string;
          updated_at: string;
          validade_dias: number;
        };
        ComputedFields: never;
        Insert: {
          atualizado_por?: string | null;
          created_at?: string;
          empresa_id: string;
          id?: string;
          updated_at?: string;
          validade_dias: number;
        };
        Update: {
          atualizado_por?: string | null;
          created_at?: string;
          empresa_id?: string;
          id?: string;
          updated_at?: string;
          validade_dias?: number;
        };
        Relationships: [
          {
            foreignKeyName: "proposta_preferencias_atualizado_por_fkey";
            columns: ["atualizado_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "proposta_preferencias_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: true;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      propostas: {
        Row: {
          atualizado_por: string | null;
          blocos_emitidos: Json | null;
          capa_variante: Database["public"]["Enums"]["proposta_modelo_capa"] | null;
          created_at: string;
          criado_por: string | null;
          empresa_id: string;
          id: string;
          mensagem: string | null;
          modelo_id: string | null;
          modo_preco: Database["public"]["Enums"]["modo_preco_proposta"];
          mostrar_economia: boolean;
          mostrar_sistema: boolean;
          negocio_id: string;
          token: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          atualizado_por?: string | null;
          blocos_emitidos?: Json | null;
          capa_variante?: Database["public"]["Enums"]["proposta_modelo_capa"] | null;
          created_at?: string;
          criado_por?: string | null;
          empresa_id: string;
          id?: string;
          mensagem?: string | null;
          modelo_id?: string | null;
          modo_preco?: Database["public"]["Enums"]["modo_preco_proposta"];
          mostrar_economia?: boolean;
          mostrar_sistema?: boolean;
          negocio_id: string;
          token?: string;
          updated_at?: string;
        };
        Update: {
          atualizado_por?: string | null;
          blocos_emitidos?: Json | null;
          capa_variante?: Database["public"]["Enums"]["proposta_modelo_capa"] | null;
          created_at?: string;
          criado_por?: string | null;
          empresa_id?: string;
          id?: string;
          mensagem?: string | null;
          modelo_id?: string | null;
          modo_preco?: Database["public"]["Enums"]["modo_preco_proposta"];
          mostrar_economia?: boolean;
          mostrar_sistema?: boolean;
          negocio_id?: string;
          token?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "propostas_atualizado_por_fkey";
            columns: ["atualizado_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "propostas_criado_por_fkey";
            columns: ["criado_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "propostas_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "propostas_modelo_id_fkey";
            columns: ["modelo_id"];
            isOneToOne: false;
            referencedRelation: "proposta_modelos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "propostas_negocio_id_fkey";
            columns: ["negocio_id"];
            isOneToOne: true;
            referencedRelation: "negocios";
            referencedColumns: ["id"];
          },
        ];
      };
      propostas_aberturas: {
        Row: {
          aberta_em: string;
          id: number;
          proposta_id: string;
        };
        ComputedFields: never;
        Insert: {
          aberta_em?: string;
          id?: never;
          proposta_id: string;
        };
        Update: {
          aberta_em?: string;
          id?: never;
          proposta_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "propostas_aberturas_proposta_id_fkey";
            columns: ["proposta_id"];
            isOneToOne: false;
            referencedRelation: "propostas";
            referencedColumns: ["id"];
          },
        ];
      };
      propostas_emissoes: {
        Row: {
          dados: NonNullable<Json>;
          dados_sha256: string;
          emitida_em: string;
          emitida_por: string;
          empresa_id: string;
          id: string;
          negocio_id: string;
          pdf_bytes: number;
          pdf_caminho: string;
          pdf_sha256: string;
          renderizador: string;
          tipo: string;
          token: string;
          validade_ate: string;
          versao: number;
        };
        ComputedFields: never;
        Insert: {
          dados: NonNullable<Json>;
          dados_sha256: string;
          emitida_em?: string;
          emitida_por: string;
          empresa_id: string;
          id?: string;
          negocio_id: string;
          pdf_bytes: number;
          pdf_caminho: string;
          pdf_sha256: string;
          renderizador: string;
          tipo?: string;
          token?: string;
          validade_ate: string;
          versao: number;
        };
        Update: {
          dados?: NonNullable<Json>;
          dados_sha256?: string;
          emitida_em?: string;
          emitida_por?: string;
          empresa_id?: string;
          id?: string;
          negocio_id?: string;
          pdf_bytes?: number;
          pdf_caminho?: string;
          pdf_sha256?: string;
          renderizador?: string;
          tipo?: string;
          token?: string;
          validade_ate?: string;
          versao?: number;
        };
        Relationships: [
          {
            foreignKeyName: "propostas_emissoes_emitida_por_fkey";
            columns: ["emitida_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "propostas_emissoes_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "propostas_emissoes_negocio_id_fkey";
            columns: ["negocio_id"];
            isOneToOne: false;
            referencedRelation: "negocios";
            referencedColumns: ["id"];
          },
        ];
      };
      recompensas: {
        Row: {
          ativa: boolean;
          created_at: string;
          criado_por: string | null;
          custo_moedas: number;
          descricao: string;
          empresa_id: string;
          estoque: number | null;
          id: string;
          imagem_caminho: string | null;
          limite_por_membro: number | null;
          nome: string;
          updated_at: string;
          validade_ate: string | null;
        };
        ComputedFields: never;
        Insert: {
          ativa?: boolean;
          created_at?: string;
          criado_por?: string | null;
          custo_moedas: number;
          descricao?: string;
          empresa_id: string;
          estoque?: number | null;
          id?: string;
          imagem_caminho?: string | null;
          limite_por_membro?: number | null;
          nome: string;
          updated_at?: string;
          validade_ate?: string | null;
        };
        Update: {
          ativa?: boolean;
          created_at?: string;
          criado_por?: string | null;
          custo_moedas?: number;
          descricao?: string;
          empresa_id?: string;
          estoque?: number | null;
          id?: string;
          imagem_caminho?: string | null;
          limite_por_membro?: number | null;
          nome?: string;
          updated_at?: string;
          validade_ate?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "recompensas_criado_por_fkey";
            columns: ["criado_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "recompensas_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      registros_pagamento: {
        Row: {
          data_recebimento: string;
          empresa_id: string;
          estornado_em: string | null;
          estornado_por_membro_id: string | null;
          estornado_por_user_id: string | null;
          id: string;
          modalidade: string;
          motivo_estorno: string | null;
          negocio_id: string;
          observacao: string | null;
          registrado_em: string;
          registrado_por_membro_id: string;
          registrado_por_user_id: string;
          substitui_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          data_recebimento: string;
          empresa_id: string;
          estornado_em?: string | null;
          estornado_por_membro_id?: string | null;
          estornado_por_user_id?: string | null;
          id?: string;
          modalidade?: string;
          motivo_estorno?: string | null;
          negocio_id: string;
          observacao?: string | null;
          registrado_em?: string;
          registrado_por_membro_id: string;
          registrado_por_user_id: string;
          substitui_id?: string | null;
        };
        Update: {
          data_recebimento?: string;
          empresa_id?: string;
          estornado_em?: string | null;
          estornado_por_membro_id?: string | null;
          estornado_por_user_id?: string | null;
          id?: string;
          modalidade?: string;
          motivo_estorno?: string | null;
          negocio_id?: string;
          observacao?: string | null;
          registrado_em?: string;
          registrado_por_membro_id?: string;
          registrado_por_user_id?: string;
          substitui_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "registros_pagamento_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "registros_pagamento_estornado_por_membro_id_fkey";
            columns: ["estornado_por_membro_id"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "registros_pagamento_negocio_id_fkey";
            columns: ["negocio_id"];
            isOneToOne: false;
            referencedRelation: "negocios";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "registros_pagamento_registrado_por_membro_id_fkey";
            columns: ["registrado_por_membro_id"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "registros_pagamento_substitui_id_fkey";
            columns: ["substitui_id"];
            isOneToOne: false;
            referencedRelation: "registros_pagamento";
            referencedColumns: ["id"];
          },
        ];
      };
      regras_temperatura: {
        Row: {
          ativa: boolean;
          atualizado_por: string | null;
          created_at: string;
          empresa_id: string;
          id: string;
          ordem: number;
          parametros: NonNullable<Json>;
          sinal: string;
          temperatura: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          ativa?: boolean;
          atualizado_por?: string | null;
          created_at?: string;
          empresa_id: string;
          id?: string;
          ordem: number;
          parametros?: NonNullable<Json>;
          sinal: string;
          temperatura: string;
          updated_at?: string;
        };
        Update: {
          ativa?: boolean;
          atualizado_por?: string | null;
          created_at?: string;
          empresa_id?: string;
          id?: string;
          ordem?: number;
          parametros?: NonNullable<Json>;
          sinal?: string;
          temperatura?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "regras_temperatura_atualizado_por_fkey";
            columns: ["atualizado_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "regras_temperatura_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      resgates: {
        Row: {
          created_at: string;
          empresa_id: string;
          id: string;
          membro_id: string;
          moedas_debitadas: number;
          recompensa_id: string;
          status: Database["public"]["Enums"]["status_resgate"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          empresa_id: string;
          id?: string;
          membro_id: string;
          moedas_debitadas: number;
          recompensa_id: string;
          status?: Database["public"]["Enums"]["status_resgate"];
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          empresa_id?: string;
          id?: string;
          membro_id?: string;
          moedas_debitadas?: number;
          recompensa_id?: string;
          status?: Database["public"]["Enums"]["status_resgate"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "resgates_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "resgates_membro_id_fkey";
            columns: ["membro_id"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "resgates_recompensa_id_fkey";
            columns: ["recompensa_id"];
            isOneToOne: false;
            referencedRelation: "recompensas";
            referencedColumns: ["id"];
          },
        ];
      };
      resumos_email_envios: {
        Row: {
          created_at: string;
          dia: string;
          empresa_id: string;
          erro: string | null;
          id: string;
          itens: number;
          janela_fim: string | null;
          janela_inicio: string | null;
          membro_id: string;
          situacao: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          dia: string;
          empresa_id: string;
          erro?: string | null;
          id?: string;
          itens?: number;
          janela_fim?: string | null;
          janela_inicio?: string | null;
          membro_id: string;
          situacao?: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          dia?: string;
          empresa_id?: string;
          erro?: string | null;
          id?: string;
          itens?: number;
          janela_fim?: string | null;
          janela_inicio?: string | null;
          membro_id?: string;
          situacao?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "resumos_email_envios_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "resumos_email_envios_empresa_id_membro_id_fkey";
            columns: ["empresa_id", "membro_id"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["empresa_id", "id"];
          },
        ];
      };
      tarefas: {
        Row: {
          concluida_em: string | null;
          concluida_por: string | null;
          created_at: string;
          criado_por: string | null;
          descricao: string | null;
          duracao_min: number;
          empresa_id: string;
          google_evento_id: string | null;
          id: string;
          negocio_id: string | null;
          responsavel_id: string | null;
          resultado: Database["public"]["Enums"]["resultado_tarefa"] | null;
          tipo: Database["public"]["Enums"]["tipo_tarefa"];
          titulo: string;
          updated_at: string;
          vence_em: string;
          vence_em_original: string;
        };
        ComputedFields: never;
        Insert: {
          concluida_em?: string | null;
          concluida_por?: string | null;
          created_at?: string;
          criado_por?: string | null;
          descricao?: string | null;
          duracao_min?: number;
          empresa_id: string;
          google_evento_id?: string | null;
          id?: string;
          negocio_id?: string | null;
          responsavel_id?: string | null;
          resultado?: Database["public"]["Enums"]["resultado_tarefa"] | null;
          tipo?: Database["public"]["Enums"]["tipo_tarefa"];
          titulo: string;
          updated_at?: string;
          vence_em: string;
          vence_em_original?: string;
        };
        Update: {
          concluida_em?: string | null;
          concluida_por?: string | null;
          created_at?: string;
          criado_por?: string | null;
          descricao?: string | null;
          duracao_min?: number;
          empresa_id?: string;
          google_evento_id?: string | null;
          id?: string;
          negocio_id?: string | null;
          responsavel_id?: string | null;
          resultado?: Database["public"]["Enums"]["resultado_tarefa"] | null;
          tipo?: Database["public"]["Enums"]["tipo_tarefa"];
          titulo?: string;
          updated_at?: string;
          vence_em?: string;
          vence_em_original?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tarefas_concluida_por_fkey";
            columns: ["concluida_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tarefas_criado_por_fkey";
            columns: ["criado_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tarefas_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tarefas_negocio_id_fkey";
            columns: ["negocio_id"];
            isOneToOne: false;
            referencedRelation: "negocios";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tarefas_responsavel_id_fkey";
            columns: ["responsavel_id"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
        ];
      };
      tarefas_automaticas_regras: {
        Row: {
          ativa: boolean;
          created_at: string;
          descricao: string | null;
          empresa_id: string;
          gatilho_setor: Database["public"]["Enums"]["setor_obra"];
          gatilho_status: string;
          id: string;
          prazo_dias_uteis: number;
          setor: Database["public"]["Enums"]["setor_obra"];
          titulo: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          ativa?: boolean;
          created_at?: string;
          descricao?: string | null;
          empresa_id: string;
          gatilho_setor: Database["public"]["Enums"]["setor_obra"];
          gatilho_status: string;
          id?: string;
          prazo_dias_uteis?: number;
          setor: Database["public"]["Enums"]["setor_obra"];
          titulo: string;
          updated_at?: string;
        };
        Update: {
          ativa?: boolean;
          created_at?: string;
          descricao?: string | null;
          empresa_id?: string;
          gatilho_setor?: Database["public"]["Enums"]["setor_obra"];
          gatilho_status?: string;
          id?: string;
          prazo_dias_uteis?: number;
          setor?: Database["public"]["Enums"]["setor_obra"];
          titulo?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tarefas_automaticas_regras_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
      tarefas_setor: {
        Row: {
          cancelada_em: string | null;
          cancelada_por: string | null;
          concluida_em: string | null;
          concluida_por: string | null;
          created_at: string;
          criado_por: string | null;
          descricao: string | null;
          empresa_id: string;
          id: string;
          motivo_cancelamento: string | null;
          negocio_id: string | null;
          obra_id: string | null;
          origem: string;
          prazo: string;
          regra_id: string | null;
          responsavel_id: string | null;
          resposta: string | null;
          setor: Database["public"]["Enums"]["setor_obra"];
          status: string;
          titulo: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          cancelada_em?: string | null;
          cancelada_por?: string | null;
          concluida_em?: string | null;
          concluida_por?: string | null;
          created_at?: string;
          criado_por?: string | null;
          descricao?: string | null;
          empresa_id: string;
          id?: string;
          motivo_cancelamento?: string | null;
          negocio_id?: string | null;
          obra_id?: string | null;
          origem?: string;
          prazo: string;
          regra_id?: string | null;
          responsavel_id?: string | null;
          resposta?: string | null;
          setor: Database["public"]["Enums"]["setor_obra"];
          status?: string;
          titulo: string;
          updated_at?: string;
        };
        Update: {
          cancelada_em?: string | null;
          cancelada_por?: string | null;
          concluida_em?: string | null;
          concluida_por?: string | null;
          created_at?: string;
          criado_por?: string | null;
          descricao?: string | null;
          empresa_id?: string;
          id?: string;
          motivo_cancelamento?: string | null;
          negocio_id?: string | null;
          obra_id?: string | null;
          origem?: string;
          prazo?: string;
          regra_id?: string | null;
          responsavel_id?: string | null;
          resposta?: string | null;
          setor?: Database["public"]["Enums"]["setor_obra"];
          status?: string;
          titulo?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tarefas_setor_empresa_id_cancelada_por_fkey";
            columns: ["empresa_id", "cancelada_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["empresa_id", "id"];
          },
          {
            foreignKeyName: "tarefas_setor_empresa_id_concluida_por_fkey";
            columns: ["empresa_id", "concluida_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["empresa_id", "id"];
          },
          {
            foreignKeyName: "tarefas_setor_empresa_id_criado_por_fkey";
            columns: ["empresa_id", "criado_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["empresa_id", "id"];
          },
          {
            foreignKeyName: "tarefas_setor_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tarefas_setor_empresa_id_obra_id_fkey";
            columns: ["empresa_id", "obra_id"];
            isOneToOne: false;
            referencedRelation: "obras";
            referencedColumns: ["empresa_id", "id"];
          },
          {
            foreignKeyName: "tarefas_setor_empresa_id_responsavel_id_fkey";
            columns: ["empresa_id", "responsavel_id"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["empresa_id", "id"];
          },
          {
            foreignKeyName: "tarefas_setor_negocio_id_fkey";
            columns: ["negocio_id"];
            isOneToOne: false;
            referencedRelation: "negocios";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tarefas_setor_regra_id_fkey";
            columns: ["regra_id"];
            isOneToOne: false;
            referencedRelation: "tarefas_automaticas_regras";
            referencedColumns: ["id"];
          },
        ];
      };
      tarefas_setor_anexos: {
        Row: {
          caminho: string;
          created_at: string;
          empresa_id: string;
          enviado_por: string | null;
          id: string;
          nome: string;
          tamanho: number;
          tarefa_id: string;
          tipo_mime: string | null;
        };
        ComputedFields: never;
        Insert: {
          caminho: string;
          created_at?: string;
          empresa_id: string;
          enviado_por?: string | null;
          id?: string;
          nome: string;
          tamanho: number;
          tarefa_id: string;
          tipo_mime?: string | null;
        };
        Update: {
          caminho?: string;
          created_at?: string;
          empresa_id?: string;
          enviado_por?: string | null;
          id?: string;
          nome?: string;
          tamanho?: number;
          tarefa_id?: string;
          tipo_mime?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "tarefas_setor_anexos_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tarefas_setor_anexos_tarefa_id_fkey";
            columns: ["tarefa_id"];
            isOneToOne: false;
            referencedRelation: "tarefas_setor";
            referencedColumns: ["id"];
          },
        ];
      };
      tarefas_setor_historico: {
        Row: {
          autor_membro_id: string | null;
          autor_user_id: string | null;
          created_at: string;
          dados: NonNullable<Json>;
          empresa_id: string;
          id: number;
          tarefa_id: string;
          tipo: string;
        };
        ComputedFields: never;
        Insert: {
          autor_membro_id?: string | null;
          autor_user_id?: string | null;
          created_at?: string;
          dados?: NonNullable<Json>;
          empresa_id: string;
          id?: never;
          tarefa_id: string;
          tipo: string;
        };
        Update: {
          autor_membro_id?: string | null;
          autor_user_id?: string | null;
          created_at?: string;
          dados?: NonNullable<Json>;
          empresa_id?: string;
          id?: never;
          tarefa_id?: string;
          tipo?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tarefas_setor_historico_tarefa_id_fkey";
            columns: ["tarefa_id"];
            isOneToOne: false;
            referencedRelation: "tarefas_setor";
            referencedColumns: ["id"];
          },
        ];
      };
      tarifas_gd_aneel: {
        Row: {
          ato: string;
          base_tributaria: string;
          cnpj: string;
          created_at: string;
          distribuidora: string;
          fonte_extraida_em: string;
          fonte_linhas: NonNullable<Json>;
          fonte_recurso_id: string;
          fonte_resposta_sha256: string;
          id: string;
          modalidade: string;
          nomes_aceitos: string[];
          pendencias_fonte: string[];
          subclasse: string;
          subgrupo: string;
          te_rs_mwh: number;
          tusd_fio_b_rs_mwh: number;
          tusd_rs_mwh: number;
          vigencia_fim: string;
          vigencia_inicio: string;
        };
        ComputedFields: never;
        Insert: {
          ato: string;
          base_tributaria: string;
          cnpj: string;
          created_at?: string;
          distribuidora: string;
          fonte_extraida_em: string;
          fonte_linhas: NonNullable<Json>;
          fonte_recurso_id: string;
          fonte_resposta_sha256: string;
          id?: string;
          modalidade: string;
          nomes_aceitos: string[];
          pendencias_fonte?: string[];
          subclasse: string;
          subgrupo: string;
          te_rs_mwh: number;
          tusd_fio_b_rs_mwh: number;
          tusd_rs_mwh: number;
          vigencia_fim: string;
          vigencia_inicio: string;
        };
        Update: {
          ato?: string;
          base_tributaria?: string;
          cnpj?: string;
          created_at?: string;
          distribuidora?: string;
          fonte_extraida_em?: string;
          fonte_linhas?: NonNullable<Json>;
          fonte_recurso_id?: string;
          fonte_resposta_sha256?: string;
          id?: string;
          modalidade?: string;
          nomes_aceitos?: string[];
          pendencias_fonte?: string[];
          subclasse?: string;
          subgrupo?: string;
          te_rs_mwh?: number;
          tusd_fio_b_rs_mwh?: number;
          tusd_rs_mwh?: number;
          vigencia_fim?: string;
          vigencia_inicio?: string;
        };
        Relationships: [];
      };
      taxas_parcelamento: {
        Row: {
          atualizado_por: string | null;
          created_at: string;
          empresa_id: string;
          id: string;
          meio: string;
          parcelas: number;
          taxa_percentual: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          atualizado_por?: string | null;
          created_at?: string;
          empresa_id: string;
          id?: string;
          meio: string;
          parcelas: number;
          taxa_percentual: number;
          updated_at?: string;
        };
        Update: {
          atualizado_por?: string | null;
          created_at?: string;
          empresa_id?: string;
          id?: string;
          meio?: string;
          parcelas?: number;
          taxa_percentual?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "taxas_parcelamento_atualizado_por_fkey";
            columns: ["atualizado_por"];
            isOneToOne: false;
            referencedRelation: "empresa_membros";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "taxas_parcelamento_empresa_id_fkey";
            columns: ["empresa_id"];
            isOneToOne: false;
            referencedRelation: "empresas";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      abrir_escalonamento_obra: {
        Args: { p_obra_id: string; p_titulo: string; p_valor?: number };
        Returns: string;
      };
      aceitar_handoff: {
        Args: { p_handoff_id: string };
        Returns: {
          contato_id: string;
          created_at: string;
          de_membro_id: string | null;
          empresa_id: string;
          id: string;
          motivo_devolucao: string | null;
          negocio_id: string;
          observacoes: string | null;
          para_membro_id: string;
          perfil_sdr_credito: Database["public"]["Enums"]["perfil_gamificacao"] | null;
          qualificacao_snapshot: NonNullable<Json>;
          respondido_em: string | null;
          respondido_por: string | null;
          status: string;
          status_qualificacao: string;
        };
        SetofOptions: {
          from: "*";
          to: "handoffs";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      acompanhamento_obra: { Args: { p_token: string }; Returns: Json };
      agenda_operacional: {
        Args: { p_ate: string; p_de: string; p_empresa_id: string };
        Returns: {
          alerta: boolean;
          cliente_nome: string;
          detalhe: string;
          equipe_id: string;
          fim: string;
          inicio: string;
          obra_id: string;
          obra_numero: number;
          situacao: string;
          tipo: string;
        }[];
      };
      agendar_instalacao_obra: {
        Args: {
          p_equipe_id: string;
          p_equipe_nome: string;
          p_equipe_telefone: string;
          p_inicio: string;
          p_motivo: string;
          p_obra_id: string;
          p_observacao: string;
          p_termino: string;
        };
        Returns: undefined;
      };
      ajustar_entrega_contratada_obra: {
        Args: { p_data: string; p_motivo: string; p_obra_id: string };
        Returns: undefined;
      };
      ajustar_orcamento_obra: {
        Args: { p_categoria: string; p_obra_id: string; p_planejado: number };
        Returns: undefined;
      };
      alterar_item_engenharia: {
        Args: { p_item_id: string; p_motivo?: string; p_status: string };
        Returns: undefined;
      };
      alterar_status_fluxo_obra: {
        Args: {
          p_obra_id: string;
          p_setor: Database["public"]["Enums"]["setor_obra"];
          p_status: string;
        };
        Returns: undefined;
      };
      anexar_arquivo_compra: {
        Args: {
          p_caminho: string;
          p_fornecedor?: string;
          p_nome: string;
          p_obra_id: string;
          p_pedido_id?: string;
          p_tipo: string;
        };
        Returns: string;
      };
      anexar_documento_cliente_compra: {
        Args: {
          p_caminho: string;
          p_descricao?: string;
          p_documento: string;
          p_nome: string;
          p_obra_id: string;
        };
        Returns: string;
      };
      anexar_nf_cliente_obra: {
        Args: { p_caminho: string; p_nome: string; p_obra_id: string };
        Returns: undefined;
      };
      anexar_nf_conta_pagar: {
        Args: { p_caminho: string; p_conta_id: string; p_nome: string };
        Returns: undefined;
      };
      anexar_orcamento_compra: {
        Args: {
          p_caminho: string;
          p_cobertura: string;
          p_condicao_pagamento: string;
          p_entrega_prevista: string;
          p_fornecedor: string;
          p_frete?: number;
          p_frete_modalidade?: string;
          p_itens: string;
          p_nome: string;
          p_obra_id: string;
          p_observacao: string;
          p_valido_ate: string;
          p_valor: number;
        };
        Returns: string;
      };
      anotar_etapa_obra: {
        Args: {
          p_etapa: Database["public"]["Enums"]["etapa_checklist_obra"];
          p_obra_id: string;
          p_texto: string;
        };
        Returns: undefined;
      };
      apagar_foto_etapa_obra: { Args: { p_foto_id: string }; Returns: string };
      aplicar_checklist_engenharia: { Args: { p_obra_id: string }; Returns: number };
      aprovar_atribuicao_lead: {
        Args: { p_id: string; p_membro_final_id?: string };
        Returns: undefined;
      };
      arquivado_so_anulacao_automatica: {
        Args: { p_anulaveis: string[]; p_ignoradas: string[]; p_novo: Json; p_velho: Json };
        Returns: boolean;
      };
      arquivar_negocio: { Args: { p_motivo: string; p_negocio_id: string }; Returns: undefined };
      assumir_tarefa_setor: { Args: { p_tarefa_id: string }; Returns: undefined };
      atribuir_participante_obra: {
        Args: {
          p_funcao?: Database["public"]["Enums"]["funcao_participante_obra"];
          p_membro_id: string;
          p_obra_id: string;
          p_principal?: boolean;
          p_setor: Database["public"]["Enums"]["setor_obra"];
          p_substitui_id?: string;
        };
        Returns: string;
      };
      atribuir_tarefa_setor: {
        Args: { p_membro_id?: string; p_tarefa_id: string };
        Returns: undefined;
      };
      atualizar_marco_obra: {
        Args: {
          p_marco: Database["public"]["Enums"]["marco_obra"];
          p_motivo?: string;
          p_obra_id: string;
          p_status: Database["public"]["Enums"]["status_marco_obra"];
        };
        Returns: undefined;
      };
      atualizar_status_resgate: {
        Args: {
          p_novo_status: Database["public"]["Enums"]["status_resgate"];
          p_resgate_id: string;
        };
        Returns: {
          created_at: string;
          empresa_id: string;
          id: string;
          membro_id: string;
          moedas_debitadas: number;
          recompensa_id: string;
          status: Database["public"]["Enums"]["status_resgate"];
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "resgates";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      atuo_em_compras: { Args: { p_empresa_id: string }; Returns: boolean };
      autorizacao_setor_obra: {
        Args: { p_obra_id: string; p_setor: Database["public"]["Enums"]["setor_obra"] };
        Returns: string;
      };
      autorizacao_tarefa_setor: { Args: { p_tarefa_id: string }; Returns: string };
      autorizar_gravacao_calculo: {
        Args: { p_negocio_id: string };
        Returns: {
          empresa_id: string;
          membro_id: string;
        }[];
      };
      avaliar_condicao_regra: { Args: { p_condicao: Json; p_payload: Json }; Returns: boolean };
      avisar_documento_cliente_recusado: {
        Args: {
          p_documento: string;
          p_item: Omit<
            Database["public"]["Tables"]["obra_engenharia_itens"]["Row"],
            Database["public"]["Tables"]["obra_engenharia_itens"]["ComputedFields"]
          >;
          p_motivo: string;
        };
        Returns: undefined;
      };
      buscar_contato_duplicado: {
        Args: { p_email: string; p_empresa_id: string; p_telefone: string };
        Returns: {
          contato_id: string;
          nome: string;
          responsavel_nome: string;
          visivel: boolean;
        }[];
      };
      calcular_entrega_contratada: {
        Args: { p_chegada: string; p_empresa_id: string };
        Returns: string;
      };
      calcular_realizado_meta: {
        Args: {
          p_ate_exclusivo: string;
          p_desde: string;
          p_empresa_id: string;
          p_membro_id: string;
          p_metrica: Database["public"]["Enums"]["metrica_meta"];
        };
        Returns: number;
      };
      calcular_receita_causal_comissao: {
        Args: {
          p_ate_exclusivo: string;
          p_desde: string;
          p_empresa_id: string;
          p_membro_id: string;
        };
        Returns: number;
      };
      cancelar_aviso_pagamento: {
        Args: { p_aviso_id: string };
        Returns: {
          comprovante_caminho: string;
          comprovante_nome: string;
          comprovante_tamanho: number;
          comprovante_tipo: string | null;
          confirmacao_id: string | null;
          contrato_id: string;
          data_pagamento: string;
          empresa_id: string;
          encerrado_em: string | null;
          encerrado_por_membro_id: string | null;
          encerrado_por_user_id: string | null;
          id: string;
          informado_em: string;
          informado_por_membro_id: string;
          informado_por_user_id: string;
          motivo_devolucao: string | null;
          negocio_id: string;
          observacao: string | null;
          situacao: string;
        };
        SetofOptions: {
          from: "*";
          to: "avisos_pagamento";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      cancelar_conta_pagar: { Args: { p_conta_id: string; p_motivo: string }; Returns: undefined };
      cancelar_desconto: { Args: { p_id: string }; Returns: undefined };
      cancelar_pedido_compra: {
        Args: { p_motivo: string; p_pedido_id: string };
        Returns: undefined;
      };
      cancelar_tarefa_setor: {
        Args: { p_motivo: string; p_tarefa_id: string };
        Returns: undefined;
      };
      chance_padrao_etapa: {
        Args: { p_marca_negociacao: boolean; p_nome: string };
        Returns: number;
      };
      chave_fornecedor: { Args: { p_nome: string }; Returns: string };
      checklist_engenharia_enviado: { Args: { p_obra_id: string }; Returns: boolean };
      ciclo_proposta_ganho_dias: { Args: { p_empresa_id: string }; Returns: number };
      compartilha_empresa: { Args: { p_user_id: string }; Returns: boolean };
      compartilha_empresa_comercial: { Args: { p_user_id: string }; Returns: boolean };
      compartilha_empresa_identidade: { Args: { p_user_id: string }; Returns: boolean };
      concessionaria_da_obra: { Args: { p_obra_id: string }; Returns: string };
      concessionaria_do_negocio: {
        Args: { p_distribuidora: string; p_empresa_id: string };
        Returns: string;
      };
      concluir_engenharia_sem_conexao: {
        Args: { p_motivo: string; p_obra_id: string };
        Returns: undefined;
      };
      concluir_resumo_email: {
        Args: { p_enviado: boolean; p_erro?: string; p_id: string };
        Returns: undefined;
      };
      concluir_tarefa_setor: {
        Args: { p_resposta?: string; p_tarefa_id: string };
        Returns: undefined;
      };
      condicoes_checklist_validas: { Args: { p: Json }; Returns: boolean };
      confirma_pagamento_cliente: { Args: { p_empresa_id: string }; Returns: boolean };
      confirmar_pagamento: {
        Args: { p_contrato_id: string };
        Returns: {
          beneficiario_membro_id: string;
          beneficiario_user_id: string;
          confirmado_em: string;
          confirmado_por_membro_id: string;
          confirmado_por_user_id: string;
          contrato_id: string;
          empresa_id: string;
          estornado_em: string | null;
          estornado_por_membro_id: string | null;
          estornado_por_user_id: string | null;
          evento_confirmacao_id: number;
          evento_estorno_id: number | null;
          id: string;
          motivo_estorno: string | null;
          negocio_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "confirmacoes_pagamento";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      confirmar_produtividade_calculadora: {
        Args: { p_empresa_id: string; p_fonte: string; p_responsavel: string; p_valor: number };
        Returns: undefined;
      };
      consumir_geracao_contrato: {
        Args: { p_geracao_id: string; p_negocio_id: string };
        Returns: {
          condicao: Json | null;
          conteudo: string;
          created_at: string;
          empresa_id: string;
          id: string;
          membro_id: string;
          motivo: string;
          negocio_id: string;
          valor: number | null;
        };
        SetofOptions: {
          from: "*";
          to: "contratos_geracoes";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      contar_marco_membro: {
        Args: {
          p_ativa_desde: string;
          p_empresa_id: string;
          p_marco: string;
          p_membro_id: string;
          p_perfil_requerido?: Database["public"]["Enums"]["perfil_gamificacao"];
        };
        Returns: number;
      };
      contexto_tarefas_setor: {
        Args: { p_ids: string[] };
        Returns: {
          cidade: string;
          cliente_nome: string;
          negocio_numero: number;
          obra_numero: number;
          tarefa_id: string;
          uf: string;
        }[];
      };
      contrato_da_pasta_comprovante: { Args: { p_caminho: string }; Returns: string };
      coordena_setor: {
        Args: { p_empresa_id: string; p_setor: Database["public"]["Enums"]["setor_obra"] };
        Returns: boolean;
      };
      corrigir_registro_pagamento: {
        Args: {
          p_data_recebimento: string;
          p_motivo: string;
          p_negocio_id: string;
          p_observacao: string;
        };
        Returns: {
          data_recebimento: string;
          empresa_id: string;
          estornado_em: string | null;
          estornado_por_membro_id: string | null;
          estornado_por_user_id: string | null;
          id: string;
          modalidade: string;
          motivo_estorno: string | null;
          negocio_id: string;
          observacao: string | null;
          registrado_em: string;
          registrado_por_membro_id: string;
          registrado_por_user_id: string;
          substitui_id: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "registros_pagamento";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      corrigir_valor_negocio: {
        Args: { p_motivo: string; p_negocio_id: string; p_novo_valor: number };
        Returns: {
          ator_id: string | null;
          beneficiario_id: string | null;
          created_at: string;
          empresa_id: string;
          entidade: string | null;
          entidade_id: string | null;
          id: number;
          payload: NonNullable<Json>;
          profile_at_event: Database["public"]["Enums"]["perfil_gamificacao"] | null;
          tipo: string;
        };
        SetofOptions: {
          from: "*";
          to: "eventos";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      criar_concessionaria: {
        Args: {
          p_copiar_de?: string;
          p_distribuidora: string;
          p_empresa_id: string;
          p_nome: string;
        };
        Returns: string;
      };
      criar_material_compra: {
        Args: {
          p_categoria: string;
          p_empresa_id: string;
          p_nome: string;
          p_potencia_w?: number;
          p_unidade: string;
        };
        Returns: string;
      };
      criar_pedido_compra: {
        Args: {
          p_categoria: string;
          p_entrega_endereco?: string;
          p_entrega_prevista: string;
          p_entrega_recebe?: string;
          p_entrega_telefone?: string;
          p_faturar_para?: string;
          p_fornecedor: string;
          p_frete: number;
          p_frete_modalidade?: string;
          p_itens: Json;
          p_numero_fornecedor: string;
          p_obra_id: string;
          p_observacao?: string;
          p_orcamento_id?: string;
          p_vencimento: string;
        };
        Returns: string;
      };
      criar_tarefa_setor: {
        Args: {
          p_descricao?: string;
          p_negocio_id?: string;
          p_obra_id?: string;
          p_prazo: string;
          p_responsavel_id?: string;
          p_setor: Database["public"]["Enums"]["setor_obra"];
          p_titulo: string;
        };
        Returns: string;
      };
      cronograma_obra: {
        Args: { p_obra_id: string };
        Returns: {
          atraso_dias: number;
          atraso_proprio: number;
          causa_etapa: string;
          dias_na_etapa: number;
          entrega_contratada: string;
          entrega_material_prevista: string;
          etapa: string;
          ordem: number;
          previsao_fim: string;
          previsao_inicio: string;
          previsto_fim: string;
          previsto_inicio: string;
          real_fim: string;
          real_inicio: string;
          situacao: string;
        }[];
      };
      dados_faturamento_obra: {
        Args: { p_obra_id: string };
        Returns: {
          bairro: string;
          cep: string;
          cidade: string;
          complemento: string;
          data_nascimento: string;
          documento: string;
          email: string;
          endereco: string;
          inscricao_estadual: string;
          logradouro: string;
          nome: string;
          numero: string;
          rg: string;
          telefone: string;
          tipo: string;
          uf: string;
        }[];
      };
      dados_nf_cliente_obra: {
        Args: { p_obra_id: string };
        Returns: {
          bairro: string;
          cep: string;
          cidade: string;
          complemento: string;
          documento: string;
          email: string;
          endereco: string;
          inscricao_estadual: string;
          logradouro: string;
          nome: string;
          numero: string;
          tipo: string;
          uf: string;
        }[];
      };
      dados_procuracao_obra: { Args: { p_obra_id: string }; Returns: Json };
      data_assinatura_contrato: {
        Args: { p_negocio_id: string; p_reserva: string };
        Returns: string;
      };
      data_pascoa: { Args: { p_ano: number }; Returns: string };
      decidir_atribuicao_lead: {
        Args: { p_automatico: boolean; p_id: string; p_membro_final_id: string };
        Returns: undefined;
      };
      decidir_desconto: {
        Args: { p_aprovar: boolean; p_id: string; p_motivo: string };
        Returns: undefined;
      };
      definir_aguardando_fluxo_obra: {
        Args: {
          p_aguardando?: Database["public"]["Enums"]["aguardando_obra"];
          p_obra_id: string;
          p_setor: Database["public"]["Enums"]["setor_obra"];
        };
        Returns: undefined;
      };
      definir_atendimento_compras: {
        Args: { p_empresa_id: string; p_setor?: Database["public"]["Enums"]["setor_obra"] };
        Returns: undefined;
      };
      definir_concessionaria_obra: {
        Args: { p_concessionaria_id: string; p_obra_id: string };
        Returns: undefined;
      };
      definir_entrega_material_prevista: {
        Args: { p_data?: string; p_obra_id: string };
        Returns: undefined;
      };
      definir_fixacao_obra: {
        Args: { p_fixacao_id?: string; p_obra_id: string };
        Returns: undefined;
      };
      definir_resumo_email: {
        Args: { p_empresa_id: string; p_ligado: boolean };
        Returns: undefined;
      };
      definir_setores_membro: {
        Args: { p_membro_id: string; p_setores: Json };
        Returns: undefined;
      };
      desarquivar_negocio: {
        Args: { p_motivo: string; p_negocio_id: string; p_novo_responsavel?: string };
        Returns: undefined;
      };
      descartar_orcamento_compra: {
        Args: { p_motivo: string; p_orcamento_id: string };
        Returns: undefined;
      };
      descontos_para_aprovar: {
        Args: { p_empresa_id: string };
        Returns: {
          created_at: string;
          id: string;
          negocio_id: string;
          percentual: number;
          preco_sugerido: number;
          solicitante: string;
          titulo: string;
        }[];
      };
      devolver_aviso_pagamento: {
        Args: { p_aviso_id: string; p_motivo: string };
        Returns: {
          comprovante_caminho: string;
          comprovante_nome: string;
          comprovante_tamanho: number;
          comprovante_tipo: string | null;
          confirmacao_id: string | null;
          contrato_id: string;
          data_pagamento: string;
          empresa_id: string;
          encerrado_em: string | null;
          encerrado_por_membro_id: string | null;
          encerrado_por_user_id: string | null;
          id: string;
          informado_em: string;
          informado_por_membro_id: string;
          informado_por_user_id: string;
          motivo_devolucao: string | null;
          negocio_id: string;
          observacao: string | null;
          situacao: string;
        };
        SetofOptions: {
          from: "*";
          to: "avisos_pagamento";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      devolver_handoff: {
        Args: { p_handoff_id: string; p_motivo: string };
        Returns: {
          contato_id: string;
          created_at: string;
          de_membro_id: string | null;
          empresa_id: string;
          id: string;
          motivo_devolucao: string | null;
          negocio_id: string;
          observacoes: string | null;
          para_membro_id: string;
          perfil_sdr_credito: Database["public"]["Enums"]["perfil_gamificacao"] | null;
          qualificacao_snapshot: NonNullable<Json>;
          respondido_em: string | null;
          respondido_por: string | null;
          status: string;
          status_qualificacao: string;
        };
        SetofOptions: {
          from: "*";
          to: "handoffs";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      dia_util: { Args: { p_data: string; p_empresa_id: string }; Returns: boolean };
      dias_uteis_entre: {
        Args: { p_empresa_id: string; p_fim: string; p_inicio: string };
        Returns: number;
      };
      documento_cliente_da_categoria: { Args: { p_categoria: string }; Returns: string };
      documento_cliente_pelo_titulo: { Args: { p_titulo: string }; Returns: string };
      documentos_cliente_compras_obra: {
        Args: { p_obra_id: string };
        Returns: {
          caminho: string;
          descricao: string;
          documento: string;
          enviado_em: string;
          nome: string;
        }[];
      };
      documentos_cliente_obra: {
        Args: { p_obra_id: string };
        Returns: {
          caminho: string;
          documento: string;
          enviado_em: string;
          nome: string;
          origem: string;
        }[];
      };
      documentos_negocio_engenharia: {
        Args: { p_obra_id: string };
        Returns: {
          anexo_id: string;
          caminho: string;
          documento: string;
          enviado_em: string;
          enviado_por: string;
          nome: string;
        }[];
      };
      documentos_recusados_negocio: {
        Args: { p_negocio_id: string };
        Returns: {
          anexo_id: string;
          documento: string;
          motivo: string;
          recusado_em: string;
          recusado_por: string;
        }[];
      };
      e_closer_de_handoff_pendente: { Args: { p_negocio_id: string }; Returns: boolean };
      e_membro_comercial: { Args: { p_empresa_id: string; p_membro_id: string }; Returns: boolean };
      e_plataforma_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      editar_material_compra: {
        Args: {
          p_categoria: string;
          p_material_id: string;
          p_nome: string;
          p_potencia_w?: number;
          p_unidade: string;
        };
        Returns: undefined;
      };
      editar_orcamento_compra: {
        Args: {
          p_cobertura: string;
          p_condicao_pagamento: string;
          p_entrega_prevista: string;
          p_fornecedor: string;
          p_frete?: number;
          p_frete_modalidade?: string;
          p_itens: string;
          p_observacao: string;
          p_orcamento_id: string;
          p_valido_ate: string;
          p_valor: number;
        };
        Returns: undefined;
      };
      editar_pedido_compra: {
        Args: {
          p_categoria: string;
          p_entrega_endereco?: string;
          p_entrega_prevista: string;
          p_entrega_recebe?: string;
          p_entrega_telefone?: string;
          p_faturar_para?: string;
          p_fornecedor: string;
          p_frete: number;
          p_frete_modalidade?: string;
          p_itens: Json;
          p_numero_fornecedor: string;
          p_observacao?: string;
          p_pedido_id: string;
          p_vencimento: string;
        };
        Returns: undefined;
      };
      editar_texto_contrato: {
        Args: { p_conteudo: string; p_negocio_id: string };
        Returns: undefined;
      };
      eletroposto_ativo: { Args: { p_empresa_id: string }; Returns: boolean };
      empresa_da_pasta_marca: { Args: { p_caminho: string }; Returns: string };
      empresa_e_solo: { Args: { p_empresa_id: string }; Returns: boolean };
      empresa_solo_autonoma: { Args: { p_empresa_id: string }; Returns: boolean };
      encerrar_participacoes_operacionais: {
        Args: {
          p_membro_id: string;
          p_motivo: string;
          p_origem: string;
          p_setor: Database["public"]["Enums"]["setor_obra"];
        };
        Returns: undefined;
      };
      encerrar_participante_obra: {
        Args: { p_motivo: string; p_participante_id: string };
        Returns: undefined;
      };
      engenharia_em_curso: { Args: { p_obra_id: string }; Returns: boolean };
      enquadramento_completo: { Args: { p_obra_id: string }; Returns: boolean };
      enquadramento_obra_json: { Args: { p_obra_id: string }; Returns: Json };
      estornar_confirmacao_pagamento: {
        Args: { p_contrato_id: string; p_motivo: string };
        Returns: {
          beneficiario_membro_id: string;
          beneficiario_user_id: string;
          confirmado_em: string;
          confirmado_por_membro_id: string;
          confirmado_por_user_id: string;
          contrato_id: string;
          empresa_id: string;
          estornado_em: string | null;
          estornado_por_membro_id: string | null;
          estornado_por_user_id: string | null;
          evento_confirmacao_id: number;
          evento_estorno_id: number | null;
          id: string;
          motivo_estorno: string | null;
          negocio_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "confirmacoes_pagamento";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      estornar_custo_obra: { Args: { p_custo_id: string; p_motivo: string }; Returns: undefined };
      estornar_lancamentos_do_evento: {
        Args: { p_estornado_por: string; p_evento_id: number };
        Returns: undefined;
      };
      estornar_lancamentos_evento: {
        Args: { p_entidade_id: string; p_eventos_tipo: string[] };
        Returns: undefined;
      };
      estornar_pagamento_conta_pagar: {
        Args: { p_conta_id: string; p_motivo: string };
        Returns: undefined;
      };
      estornar_registro_pagamento: {
        Args: { p_motivo: string; p_negocio_id: string };
        Returns: {
          data_recebimento: string;
          empresa_id: string;
          estornado_em: string | null;
          estornado_por_membro_id: string | null;
          estornado_por_user_id: string | null;
          id: string;
          modalidade: string;
          motivo_estorno: string | null;
          negocio_id: string;
          observacao: string | null;
          registrado_em: string;
          registrado_por_membro_id: string;
          registrado_por_user_id: string;
          substitui_id: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "registros_pagamento";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      estornar_registro_pagamento_interno: {
        Args: {
          p_membro_id: string;
          p_motivo: string;
          p_negocio: Omit<
            Database["public"]["Tables"]["negocios"]["Row"],
            Database["public"]["Tables"]["negocios"]["ComputedFields"]
          >;
          p_tipo_atividade: string;
        };
        Returns: {
          data_recebimento: string;
          empresa_id: string;
          estornado_em: string | null;
          estornado_por_membro_id: string | null;
          estornado_por_user_id: string | null;
          id: string;
          modalidade: string;
          motivo_estorno: string | null;
          negocio_id: string;
          observacao: string | null;
          registrado_em: string;
          registrado_por_membro_id: string;
          registrado_por_user_id: string;
          substitui_id: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "registros_pagamento";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      etapa_nao_se_aplica_obra: {
        Args: {
          p_etapa: Database["public"]["Enums"]["etapa_checklist_obra"];
          p_motivo: string;
          p_obra_id: string;
        };
        Returns: undefined;
      };
      exigir_admin_obra_solo: { Args: { p_obra_id: string }; Returns: string };
      exigir_editar_precos_compra: { Args: { p_empresa_id: string }; Returns: undefined };
      expirar_atribuicoes_leads: { Args: Record<PropertyKey, never>; Returns: undefined };
      fechar_comissao: { Args: { p_comissao_id: string }; Returns: undefined };
      fechar_escalonamento_obra: {
        Args: { p_escalonamento_id: string; p_resolucao: string };
        Returns: undefined;
      };
      feriado_nacional: { Args: { p_data: string }; Returns: boolean };
      feriados_periodo: {
        Args: { p_ate: string; p_de: string; p_empresa_id: string };
        Returns: {
          data: string;
          nome: string;
        }[];
      };
      garantir_obra: { Args: { p_negocio_id: string }; Returns: string };
      gera_procuracao_pelo_titulo: { Args: { p_titulo: string }; Returns: boolean };
      gerar_contrato_com_condicao: {
        Args: { p_geracao_id: string; p_negocio_id: string };
        Returns: undefined;
      };
      gerar_link_cliente_obra: { Args: { p_obra_id: string }; Returns: string };
      gravar_arquivo_compra: {
        Args: {
          p_caminho: string;
          p_fornecedor: string;
          p_nome: string;
          p_obra_id: string;
          p_pedido_id: string;
          p_tipo: string;
        };
        Returns: string;
      };
      gravar_itens_pedido_compra: {
        Args: {
          p_itens: Json;
          p_kit: Json;
          p_pedido: Omit<
            Database["public"]["Tables"]["compras_pedidos"]["Row"],
            Database["public"]["Tables"]["compras_pedidos"]["ComputedFields"]
          >;
        };
        Returns: number;
      };
      gravar_status_fluxo_obra: {
        Args: {
          p_aut: string;
          p_obra_id: string;
          p_origem: string;
          p_setor: Database["public"]["Enums"]["setor_obra"];
          p_status: string;
        };
        Returns: undefined;
      };
      hoje_brasilia: { Args: Record<PropertyKey, never>; Returns: string };
      identidade_membros: {
        Args: { p_empresa_id: string };
        Returns: {
          avatar_caminho: string;
          membro_id: string;
          nome: string;
        }[];
      };
      importar_lista_equipamentos: { Args: { p_empresa_id: string; p_itens: Json }; Returns: Json };
      importar_tabela_precos: {
        Args: {
          p_caminho: string;
          p_data_tabela: string;
          p_empresa_id: string;
          p_fornecedor: string;
          p_ignoradas: number;
          p_itens: Json;
          p_linhas_lidas: number;
          p_mapa: Json;
          p_nome_arquivo: string;
          p_valido_ate?: string;
        };
        Returns: Json;
      };
      incrementar_preenchimento_formulario: { Args: { p_id: string }; Returns: undefined };
      incrementar_visualizacao_formulario: { Args: { p_id: string }; Returns: undefined };
      indicadores_engenharia: { Args: { p_desde: string; p_empresa_id: string }; Returns: Json };
      informar_pagamento: {
        Args: {
          p_caminho: string;
          p_contrato_id: string;
          p_data_pagamento: string;
          p_nome: string;
          p_observacao: string;
        };
        Returns: {
          comprovante_caminho: string;
          comprovante_nome: string;
          comprovante_tamanho: number;
          comprovante_tipo: string | null;
          confirmacao_id: string | null;
          contrato_id: string;
          data_pagamento: string;
          empresa_id: string;
          encerrado_em: string | null;
          encerrado_por_membro_id: string | null;
          encerrado_por_user_id: string | null;
          id: string;
          informado_em: string;
          informado_por_membro_id: string;
          informado_por_user_id: string;
          motivo_devolucao: string | null;
          negocio_id: string;
          observacao: string | null;
          situacao: string;
        };
        SetofOptions: {
          from: "*";
          to: "avisos_pagamento";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      iniciar_atuacao_engenharia: { Args: { p_obra_id: string }; Returns: string };
      iniciar_compra_obra: { Args: { p_obra_id: string }; Returns: undefined };
      inserir_checklist_engenharia_padrao: { Args: { p_empresa_id: string }; Returns: undefined };
      inserir_concessionaria_copel: { Args: { p_empresa_id: string }; Returns: undefined };
      inserir_fixacoes_telhado_padrao: { Args: { p_empresa_id: string }; Returns: undefined };
      inserir_prazos_engenharia_padrao: { Args: { p_empresa_id: string }; Returns: undefined };
      inserir_prazos_etapas_obra_padrao: { Args: { p_empresa_id: string }; Returns: undefined };
      inserir_registro_pagamento: {
        Args: {
          p_data: string;
          p_membro_id: string;
          p_negocio: Omit<
            Database["public"]["Tables"]["negocios"]["Row"],
            Database["public"]["Tables"]["negocios"]["ComputedFields"]
          >;
          p_observacao: string;
          p_substitui_id: string;
        };
        Returns: {
          data_recebimento: string;
          empresa_id: string;
          estornado_em: string | null;
          estornado_por_membro_id: string | null;
          estornado_por_user_id: string | null;
          id: string;
          modalidade: string;
          motivo_estorno: string | null;
          negocio_id: string;
          observacao: string | null;
          registrado_em: string;
          registrado_por_membro_id: string;
          registrado_por_user_id: string;
          substitui_id: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "registros_pagamento";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      inserir_regras_temperatura_padrao: { Args: { p_empresa_id: string }; Returns: undefined };
      inserir_tarefas_automaticas_padrao: { Args: { p_empresa_id: string }; Returns: undefined };
      item_vale_no_enquadramento: {
        Args: { p_condicoes: Json; p_enquadramento: Json };
        Returns: boolean;
      };
      lancar_conta_pagar_obra: {
        Args: {
          p_categoria: string;
          p_descricao: string;
          p_fornecedor: string;
          p_obra_id: string;
          p_valor: number;
          p_vencimento: string;
        };
        Returns: string;
      };
      lancar_custo_obra: {
        Args: {
          p_categoria: string;
          p_data: string;
          p_descricao: string;
          p_obra_id: string;
          p_valor: number;
        };
        Returns: string;
      };
      lancar_preco_compra: {
        Args: {
          p_codigo?: string;
          p_data: string;
          p_fornecedor: string;
          p_material_id: string;
          p_preco: number;
        };
        Returns: undefined;
      };
      limite_desconto_membro: { Args: { p_membro_id: string }; Returns: number };
      limite_usuarios_empresa: { Args: { p_empresa_id: string }; Returns: number };
      marca_da_empresa: {
        Args: { p_empresa_id: string };
        Returns: {
          cor_destaque: string;
          cor_primaria: string;
          logo_escuro_url: string;
          logo_url: string;
        }[];
      };
      marcar_etapa_obra: {
        Args: {
          p_data: string;
          p_etapa: Database["public"]["Enums"]["etapa_checklist_obra"];
          p_feita: boolean;
          p_obra_id: string;
        };
        Returns: undefined;
      };
      marcar_parado_fluxo_obra: {
        Args: {
          p_motivo?: string;
          p_obra_id: string;
          p_parado: boolean;
          p_setor: Database["public"]["Enums"]["setor_obra"];
        };
        Returns: undefined;
      };
      marcar_venda_alterada_obra: { Args: { p_negocio_id: string }; Returns: undefined };
      materiais_para_kit: {
        Args: { p_empresa_id: string };
        Returns: {
          categoria: string;
          data_preco: string;
          id: string;
          nome: string;
          potencia_w: number;
          tem_preco: boolean;
          unidade: string;
        }[];
      };
      membro_ativo: { Args: { p_empresa_id: string }; Returns: boolean };
      membro_atua_no_setor: {
        Args: {
          p_empresa_id: string;
          p_membro_id: string;
          p_setor: Database["public"]["Enums"]["setor_obra"];
        };
        Returns: boolean;
      };
      membros_do_setor: {
        Args: { p_empresa_id: string; p_setor: Database["public"]["Enums"]["setor_obra"] };
        Returns: {
          capacidade: Database["public"]["Enums"]["capacidade_obra"];
          membro_id: string;
        }[];
      };
      meu_limite_desconto: { Args: { p_empresa_id: string }; Returns: number };
      meu_membro_id: { Args: { p_empresa_id: string }; Returns: string };
      minhas_substituicoes: {
        Args: { p_empresa_id: string };
        Returns: {
          obra_id: string;
          principal_id: string;
          setor: Database["public"]["Enums"]["setor_obra"];
        }[];
      };
      normalizar_nome_distribuidora: { Args: { p: string }; Returns: string };
      notificar_aviso_pagamento: {
        Args: {
          p_aviso: Omit<
            Database["public"]["Tables"]["avisos_pagamento"]["Row"],
            Database["public"]["Tables"]["avisos_pagamento"]["ComputedFields"]
          >;
          p_tipo: string;
        };
        Returns: undefined;
      };
      obra_concluida_pro: { Args: { p_obra_id: string }; Returns: boolean };
      obra_da_pasta_engenharia: { Args: { p_caminho: string }; Returns: string };
      obra_da_pasta_foto: { Args: { p_nome: string }; Returns: string };
      obra_snapshot_comercial: { Args: { p_negocio_id: string }; Returns: Json };
      obra_snapshot_tecnico: { Args: { p_negocio_id: string }; Returns: Json };
      obra_tem_orcamento_conexao: { Args: { p_obra_id: string }; Returns: boolean };
      obras_operacao: {
        Args: { p_obra_id?: string };
        Returns: {
          alerta_pagamento_estornado_em: string;
          cancelada_em: string;
          cancelamento_motivo: string;
          cidade: string;
          cliente_data_nascimento: string;
          cliente_documento: string;
          cliente_email: string;
          cliente_endereco: string;
          cliente_inscricao_estadual: string;
          cliente_nome: string;
          cliente_rg: string;
          cliente_telefone: string;
          cliente_telefone2: string;
          concessionaria_id: string;
          created_at: string;
          empresa_id: string;
          numero: number;
          obra_id: string;
          pausa_motivo: string;
          pausada_em: string;
          potencia_kwp: number;
          snapshot: Json;
          snapshot_versao: number;
          tipo_ligacao: Database["public"]["Enums"]["tipo_ligacao"];
          uf: string;
          unidade_consumidora: string;
          updated_at: string;
          venda_alterada_em: string;
        }[];
      };
      obras_sem_concessionaria_por_distribuidora: {
        Args: { p_empresa_id: string };
        Returns: {
          distribuidora: string;
          obras: number;
        }[];
      };
      opcoes_eletroposto_validas: { Args: { p_modelos: string[] }; Returns: boolean };
      opcoes_enquadramento_engenharia: { Args: Record<PropertyKey, never>; Returns: Json };
      oportunidades_pendentes_equipe: {
        Args: { p_empresa_id: string };
        Returns: {
          contato_cidade: string;
          contato_nome: string;
          contato_uf: string;
          destinatario_nome: string;
          e_decisor: boolean;
          enviado_em: string;
          forma_pagamento: string;
          handoff_id: string;
          negocio_id: string;
          negocio_numero: number;
          orcamento_outra_empresa: boolean;
          prazo_instalacao: string;
          sdr_nome: string;
          status_qualificacao: string;
          telefone_informado: boolean;
          tipo_cliente: string;
        }[];
      };
      orcamento_inicial_obra: {
        Args: { p_obra_id: string };
        Returns: {
          categoria: string;
          planejado: number;
        }[];
      };
      pagamento_cliente_obra: {
        Args: { p_obra_id: string };
        Returns: {
          comprovante_caminho: string;
          comprovante_nome: string;
          condicao: string;
          confirmado_em: string;
          confirmado_por_membro_id: string;
          situacao: string;
          valor: number;
        }[];
      };
      pagamentos_a_confirmar: {
        Args: { p_empresa_id: string };
        Returns: {
          aviso_id: string;
          cidade: string;
          cliente_nome: string;
          comprovante_caminho: string;
          comprovante_nome: string;
          condicao: string;
          contrato_id: string;
          data_pagamento: string;
          informado_em: string;
          informado_por_membro_id: string;
          negocio_id: string;
          negocio_numero: number;
          observacao: string;
          uf: string;
          valor: number;
        }[];
      };
      pasta_compras_obra: { Args: { p_caminho: string }; Returns: string };
      pasta_compras_precos: { Args: { p_caminho: string }; Returns: string };
      pasta_financeiro_obra: {
        Args: { p_caminho: string };
        Returns: {
          obra_id: string;
          tipo: string;
        }[];
      };
      pedir_justificativa_atraso: { Args: { p_etapa: string; p_obra_id: string }; Returns: string };
      pendencias_contrato_contato: { Args: { p_contato_id: string }; Returns: string[] };
      pendencias_documentos_contrato: { Args: { p_negocio_id: string }; Returns: string[] };
      pode_decidir_desconto: {
        Args: {
          p_membro_id: string;
          p_solicitacao: Omit<
            Database["public"]["Tables"]["descontos_solicitacoes"]["Row"],
            Database["public"]["Tables"]["descontos_solicitacoes"]["ComputedFields"]
          >;
        };
        Returns: boolean;
      };
      pode_editar_precos_compra: { Args: { p_empresa_id: string }; Returns: boolean };
      pode_enviar_pasta_compras: { Args: { p_caminho: string }; Returns: boolean };
      pode_enviar_pasta_compras_precos: { Args: { p_caminho: string }; Returns: boolean };
      pode_enviar_pasta_engenharia: { Args: { p_caminho: string }; Returns: boolean };
      pode_enviar_pasta_financeiro: { Args: { p_caminho: string }; Returns: boolean };
      pode_enviar_pasta_tarefa_setor: { Args: { p_caminho: string }; Returns: boolean };
      pode_enviar_pasta_vistoria: { Args: { p_caminho: string }; Returns: boolean };
      pode_escalonar_obra: { Args: { p_obra_id: string }; Returns: boolean };
      pode_gerir_equipes_instalacao: { Args: { p_empresa_id: string }; Returns: boolean };
      pode_informar_pagamento: { Args: { p_contrato_id: string }; Returns: boolean };
      pode_ler_documento_cliente_anexo: { Args: { p_caminho: string }; Returns: boolean };
      pode_ler_documento_cliente_compras: { Args: { p_caminho: string }; Returns: boolean };
      pode_ler_documento_cliente_engenharia: { Args: { p_caminho: string }; Returns: boolean };
      pode_ler_documentos_cliente_obra: { Args: { p_obra_id: string }; Returns: boolean };
      pode_registrar_pagamento_negocio: { Args: { p_negocio_id: string }; Returns: boolean };
      pode_responder_handoff: { Args: { p_handoff_id: string }; Returns: boolean };
      pode_ver_avatar: { Args: { p_pasta: string }; Returns: boolean };
      pode_ver_comprovante_pagamento: {
        Args: { p_caminho: string; p_dono: string };
        Returns: boolean;
      };
      pode_ver_contato: { Args: { p_contato_id: string }; Returns: boolean };
      pode_ver_contato_linha: {
        Args: { p_contato_id: string; p_criado_por: string; p_empresa_id: string };
        Returns: boolean;
      };
      pode_ver_custos_obra: { Args: { p_obra_id: string }; Returns: boolean };
      pode_ver_documentos_engenharia: { Args: { p_obra_id: string }; Returns: boolean };
      pode_ver_financeiro_negocio: { Args: { p_negocio_id: string }; Returns: boolean };
      pode_ver_negocio: { Args: { p_negocio_id: string }; Returns: boolean };
      pode_ver_nf_cliente_obra: { Args: { p_obra_id: string }; Returns: boolean };
      pode_ver_obra: { Args: { p_obra_id: string }; Returns: boolean };
      pode_ver_obra_operacao: { Args: { p_obra_id: string }; Returns: boolean };
      pode_ver_pasta_anexo: { Args: { p_caminho: string }; Returns: boolean };
      pode_ver_pasta_compras: { Args: { p_caminho: string }; Returns: boolean };
      pode_ver_pasta_compras_precos: { Args: { p_caminho: string }; Returns: boolean };
      pode_ver_pasta_engenharia: { Args: { p_caminho: string }; Returns: boolean };
      pode_ver_pasta_financeiro: { Args: { p_caminho: string }; Returns: boolean };
      pode_ver_pasta_tarefa_setor: { Args: { p_caminho: string }; Returns: boolean };
      pode_ver_pasta_vistoria: { Args: { p_caminho: string }; Returns: boolean };
      pode_ver_pdf_proposta_emitida: { Args: { p_caminho: string }; Returns: boolean };
      pode_ver_pedidos_compra: { Args: { p_obra_id: string }; Returns: boolean };
      pode_ver_precos_compra: { Args: { p_empresa_id: string }; Returns: boolean };
      pode_ver_responsavel: {
        Args: { p_empresa_id: string; p_responsavel_id: string };
        Returns: boolean;
      };
      pode_ver_tarefa_setor: { Args: { p_tarefa_id: string }; Returns: boolean };
      pode_ver_valor_vendido_obra: { Args: { p_obra_id: string }; Returns: boolean };
      pode_ver_vistoria_obra: { Args: { p_obra_id: string }; Returns: boolean };
      posso_decidir_desconto: { Args: { p_id: string }; Returns: boolean };
      potencia_item_importacao: { Args: { p_descricao: string; p_item: Json }; Returns: number };
      prazo_dias_restantes: {
        Args: { p_empresa_id: string; p_hoje: string; p_limite: string };
        Returns: number;
      };
      prazo_restante: {
        Args: { p_contagem: string; p_empresa_id: string; p_hoje: string; p_limite: string };
        Returns: number;
      };
      prazos_engenharia: {
        Args: { p_empresa_id: string };
        Returns: {
          chave: string;
          contagem: string;
          dias_restantes: number;
          inicio: string;
          limite: string;
          obra_id: string;
        }[];
      };
      prazos_obras: {
        Args: { p_obra_ids: string[] };
        Returns: {
          atraso_entrega: number;
          concluida_em: string;
          entrega_contratada: string;
          entrega_prevista: string;
          etapa_atual: string;
          etapas_concluidas: string[];
          maior_atraso: number;
          maior_atraso_etapa: string;
          obra_id: string;
          progresso: number;
          vence_em: number;
          vence_etapa: string;
        }[];
      };
      precos_atuais_compra: {
        Args: { p_empresa_id: string };
        Returns: {
          codigo_fornecedor: string;
          data_preco: string;
          descricao_fornecedor: string;
          fornecedor: string;
          fornecedor_chave: string;
          material_id: string;
          preco: number;
          tabela_id: string;
        }[];
      };
      precos_eletroposto_validos: {
        Args: { p_modelos: string[]; p_precos: Json };
        Returns: boolean;
      };
      preparar_escrita_compras_obra: { Args: { p_obra_id: string }; Returns: string };
      preparar_escrita_conta_pagar: {
        Args: { p_conta_id: string };
        Returns: {
          categoria: string;
          comprovante_caminho: string | null;
          comprovante_nome: string | null;
          created_at: string;
          criado_por: string | null;
          custo_id: string | null;
          descricao: string | null;
          empresa_id: string;
          encerrada_em: string | null;
          encerrada_por: string | null;
          fornecedor: string;
          id: string;
          motivo: string | null;
          nf_anexada_em: string | null;
          nf_caminho: string | null;
          nf_nome: string | null;
          obra_id: string;
          pago_em: string | null;
          pago_por: string | null;
          situacao: string;
          updated_at: string;
          valor: number;
          vencimento: string;
        };
        SetofOptions: {
          from: "*";
          to: "obra_contas_pagar";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      preparar_escrita_obra: {
        Args: {
          p_bloquear_pausada: boolean;
          p_obra_id: string;
          p_setor: Database["public"]["Enums"]["setor_obra"];
        };
        Returns: string;
      };
      preparar_escrita_orcamento_compra: {
        Args: { p_orcamento_id: string };
        Returns: Record<string, unknown>;
      };
      preparar_escrita_pedido_compra: {
        Args: { p_pedido_id: string };
        Returns: Record<string, unknown>;
      };
      prever_etapa_obra: {
        Args: {
          p_data: string;
          p_etapa: Database["public"]["Enums"]["etapa_checklist_obra"];
          p_obra_id: string;
        };
        Returns: undefined;
      };
      produto_da_empresa: { Args: { p_empresa_id: string }; Returns: string };
      progresso_conquistas_membro: {
        Args: { p_empresa_id: string };
        Returns: {
          alvo: number;
          conquista_id: string;
          realizado: number;
        }[];
      };
      ranking_gamificacao: {
        Args: {
          p_ate?: string;
          p_desde?: string;
          p_empresa_id: string;
          p_perfil: Database["public"]["Enums"]["perfil_gamificacao"];
        };
        Returns: {
          membro_id: string;
          total_xp: number;
        }[];
      };
      reabrir_tarefa_setor: { Args: { p_tarefa_id: string }; Returns: undefined };
      reavaliar_credito_condicionado_valor: {
        Args: { p_estornado_por: string; p_evento_won_id: number; p_novo_valor: number };
        Returns: undefined;
      };
      reconciliar_checklist_engenharia: {
        Args: { p_aut: string; p_obra_id: string };
        Returns: undefined;
      };
      registrar_anexo_tarefa_setor: {
        Args: { p_caminho: string; p_nome: string };
        Returns: string;
      };
      registrar_arquivo_protocolo_engenharia: {
        Args: { p_caminho: string; p_evento_id: string; p_nome: string };
        Returns: string;
      };
      registrar_arquivo_vistoria_engenharia: {
        Args: { p_caminho: string; p_evento_id: string; p_nome: string };
        Returns: string;
      };
      registrar_documento_engenharia: {
        Args: { p_caminho: string; p_item_id: string; p_nome: string };
        Returns: string;
      };
      registrar_envio_captura: {
        Args: { p_formulario_id: string; p_origem: string };
        Returns: boolean;
      };
      registrar_evento_protocolo_engenharia: {
        Args: {
          p_categoria?: string;
          p_descricao?: string;
          p_ocorrido_em: string;
          p_prazo_interno?: string;
          p_protocolo_id: string;
          p_tipo: string;
        };
        Returns: string;
      };
      registrar_evento_vistoria_engenharia: {
        Args: { p_data: string; p_descricao?: string; p_tipo: string; p_vistoria_id: string };
        Returns: string;
      };
      registrar_foto_etapa_obra: {
        Args: {
          p_caminho: string;
          p_etapa: Database["public"]["Enums"]["etapa_checklist_obra"];
          p_obra_id: string;
        };
        Returns: string;
      };
      registrar_historico_obra: {
        Args: {
          p_dados: Json;
          p_obra_id: string;
          p_setor: Database["public"]["Enums"]["setor_obra"];
          p_tipo: string;
        };
        Returns: undefined;
      };
      registrar_historico_tarefa_setor: {
        Args: { p_dados: Json; p_empresa_id: string; p_tarefa_id: string; p_tipo: string };
        Returns: undefined;
      };
      registrar_nf_pedido_compra: {
        Args: {
          p_caminho: string;
          p_nf_numero: string;
          p_nf_valor: number;
          p_nome: string;
          p_pedido_id: string;
        };
        Returns: string;
      };
      registrar_obra_rede_engenharia: {
        Args: {
          p_data: string;
          p_etapa: string;
          p_motivo?: string;
          p_obra_id: string;
          p_prazo_dias?: number;
        };
        Returns: undefined;
      };
      registrar_pacote_protocolo: { Args: { p_evento_id: string }; Returns: number };
      registrar_pagamento_conta_pagar: {
        Args: {
          p_comprovante_caminho: string;
          p_comprovante_nome: string;
          p_conta_id: string;
          p_nf_caminho?: string;
          p_nf_nome?: string;
          p_pago_em: string;
        };
        Returns: undefined;
      };
      registrar_pagamento_negocio: {
        Args: { p_data_recebimento?: string; p_negocio_id: string; p_observacao?: string };
        Returns: {
          data_recebimento: string;
          empresa_id: string;
          estornado_em: string | null;
          estornado_por_membro_id: string | null;
          estornado_por_user_id: string | null;
          id: string;
          modalidade: string;
          motivo_estorno: string | null;
          negocio_id: string;
          observacao: string | null;
          registrado_em: string;
          registrado_por_membro_id: string;
          registrado_por_user_id: string;
          substitui_id: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "registros_pagamento";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      registrar_passo_engenharia: {
        Args: { p_acao: string; p_obra_id: string; p_observacao?: string; p_passo: number };
        Returns: string;
      };
      registrar_protocolo_engenharia: {
        Args: {
          p_canal: string;
          p_distribuidora: string;
          p_numero: string;
          p_obra_id: string;
          p_observacao?: string;
          p_protocolado_em: string;
          p_tipo_solicitacao: string;
        };
        Returns: string;
      };
      registrar_recebimento_pedido_compra: {
        Args: { p_itens: Json; p_pedido_id: string };
        Returns: undefined;
      };
      regras_temperatura_negocios: {
        Args: { p_negocio_ids: string[] };
        Returns: {
          atendida: boolean;
          dias: number;
          negocio_id: string;
          ordem: number;
          parametros: Json;
          regra_id: string;
          sinal: string;
          temperatura: string;
        }[];
      };
      remover_anexo_tarefa_setor: { Args: { p_anexo_id: string }; Returns: string };
      reservar_resumo_email: {
        Args: {
          p_dia: string;
          p_empresa_id: string;
          p_itens: number;
          p_janela_fim: string;
          p_janela_inicio: string;
          p_membro_id: string;
        };
        Returns: string;
      };
      responder_justificativa_atraso: {
        Args: { p_justificativa_id: string; p_texto: string };
        Returns: undefined;
      };
      resposta_enquadramento_valida: {
        Args: { p_pergunta: string; p_resposta: string };
        Returns: boolean;
      };
      resumo_email_pendentes: {
        Args: { p_ate: string; p_dia: string };
        Returns: {
          criada_em: string;
          email: string;
          empresa_id: string;
          empresa_nome: string;
          janela_inicio: string;
          link: string;
          membro_id: string;
          mensagem: string;
          nome: string;
          notificacao_id: string;
          tipo: string;
        }[];
      };
      salvar_cnpj_empresa: { Args: { p_cnpj: string; p_empresa_id: string }; Returns: undefined };
      salvar_configuracoes_empresa: {
        Args: {
          p_dias_considerado_parado?: number;
          p_empresa_id: string;
          p_horas_considerado_sem_contato?: number;
          p_modo_distribuicao_leads?: Database["public"]["Enums"]["modo_distribuicao_leads"];
          p_percentual_leads_sdr?: number;
        };
        Returns: undefined;
      };
      salvar_enquadramento_engenharia: {
        Args: { p_obra_id: string; p_respostas: Json };
        Returns: undefined;
      };
      salvar_margens_compra: {
        Args: { p_empresa_id: string; p_margens: Json };
        Returns: undefined;
      };
      salvar_regras_temperatura: {
        Args: { p_empresa_id: string; p_regras: Json };
        Returns: undefined;
      };
      salvar_taxas_cartao: {
        Args: { p_empresa_id: string; p_taxa_mensal: number; p_taxas: Json };
        Returns: undefined;
      };
      salvar_taxas_parcelamento: {
        Args: { p_empresa_id: string; p_meio: string; p_taxas: Json };
        Returns: undefined;
      };
      semear_padrao_copel: { Args: { p_concessionaria_id: string }; Returns: undefined };
      semear_regras_eletroposto: { Args: { p_empresa_id: string }; Returns: undefined };
      sequencia_produtiva_membro: {
        Args: { p_empresa_id: string };
        Returns: {
          semana: Json;
          sequencia: number;
        }[];
      };
      setor_atende_compras: {
        Args: { p_empresa_id: string };
        Returns: Database["public"]["Enums"]["setor_obra"];
      };
      setor_custos_obra: {
        Args: { p_obra_id: string };
        Returns: Database["public"]["Enums"]["setor_obra"];
      };
      setor_efetivo_obra: {
        Args: { p_empresa_id: string; p_setor: Database["public"]["Enums"]["setor_obra"] };
        Returns: Database["public"]["Enums"]["setor_obra"];
      };
      setor_etapa_obra: {
        Args: { p_etapa: string };
        Returns: Database["public"]["Enums"]["setor_obra"];
      };
      setor_prazo_obra: {
        Args: { p_chave: string };
        Returns: Database["public"]["Enums"]["setor_obra"];
      };
      setor_registro_vistoria: {
        Args: { p_obra_id: string; p_tipo: string };
        Returns: Database["public"]["Enums"]["setor_obra"];
      };
      setores_da_obra: {
        Args: { p_empresa_id: string };
        Returns: Database["public"]["Enums"]["setor_obra"][];
      };
      sincronizar_compras_obra: { Args: { p_aut: string; p_obra_id: string }; Returns: undefined };
      situacao_registro_pagamento: { Args: { p_negocio_id: string }; Returns: string };
      situacao_vistoria_obra: {
        Args: { p_obra_id: string };
        Returns: {
          agendada_para: string;
          conexao_confirmada_em: string;
          medidor_adequado_em: string;
          realizada_em: string;
          solicitada_em: string;
          status: string;
        }[];
      };
      solicitar_desconto: {
        Args: { p_motivo: string; p_negocio_id: string; p_percentual: number };
        Returns: string;
      };
      solicitar_resgate: {
        Args: { p_recompensa_id: string };
        Returns: {
          created_at: string;
          empresa_id: string;
          id: string;
          membro_id: string;
          moedas_debitadas: number;
          recompensa_id: string;
          status: Database["public"]["Enums"]["status_resgate"];
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "resgates";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      solicitar_vistoria_engenharia: {
        Args: {
          p_numero?: string;
          p_obra_id: string;
          p_observacao?: string;
          p_solicitada_em: string;
        };
        Returns: string;
      };
      somar_dias_prazo: {
        Args: { p_contagem: string; p_dias: number; p_empresa_id: string; p_inicio: string };
        Returns: string;
      };
      somar_dias_uteis: {
        Args: { p_dias: number; p_empresa_id: string; p_inicio: string };
        Returns: string;
      };
      status_pagamento_contrato: {
        Args: { p_contrato_id: string };
        Returns: Database["public"]["Enums"]["status_pagamento_contrato"];
      };
      substituto_ativo_obra: {
        Args: { p_obra_id: string; p_setor: Database["public"]["Enums"]["setor_obra"] };
        Returns: string;
      };
      sugerir_termino_instalacao: {
        Args: { p_empresa_id: string; p_inicio: string };
        Returns: string;
      };
      tarefa_da_pasta_anexo: { Args: { p_caminho: string }; Returns: string };
      tem_acesso_comercial: { Args: { p_empresa_id: string }; Returns: boolean };
      tem_acesso_financeiro: { Args: { p_empresa_id: string }; Returns: boolean };
      tem_modelo_procuracao: { Args: { p_empresa_id: string }; Returns: boolean };
      tem_papel: {
        Args: { p_empresa_id: string; p_papeis: Database["public"]["Enums"]["papel_membro"][] };
        Returns: boolean;
      };
      temperatura_negocios: {
        Args: { p_negocio_ids: string[] };
        Returns: {
          dias: number;
          negocio_id: string;
          sinal: string;
          temperatura: string;
        }[];
      };
      trajetoria_engenharia: { Args: { p_empresa_id: string }; Returns: Json };
      travar_negocio_retificacao: {
        Args: { p_negocio_id: string };
        Returns: {
          arquivado_em: string | null;
          arquivado_por: string | null;
          autoconsumo_percentual: number | null;
          consumo_estimado_kwh: number | null;
          consumo_medio_kwh: number | null;
          consumo_mensal_kwh: number[] | null;
          contato_id: string;
          created_at: string;
          criado_por: string | null;
          descricao: string | null;
          empresa_id: string;
          endereco_instalacao: string | null;
          estrutura_telhado: string | null;
          etapa_desde: string;
          etapa_id: string;
          fechado_em: string | null;
          fechamento_previsto: string | null;
          fechamento_previsto_em: string | null;
          funil_id: string;
          handoff_origem_id: string | null;
          icms: number | null;
          id: string;
          iluminacao_publica_mensal: number;
          motivo_arquivamento: string | null;
          motivo_perda_detalhe: string | null;
          motivo_perda_id: string | null;
          numero: number;
          origem_id: string | null;
          padrao_cliente: string | null;
          perfil_respondido_em: string | null;
          qualif_busca_financiamento: boolean | null;
          qualif_distribuidora: string | null;
          qualif_e_decisor: boolean | null;
          qualif_forma_pagamento: string | null;
          qualif_imovel_proprio: boolean | null;
          qualif_objetivo: string | null;
          qualif_observacoes: string | null;
          qualif_orcamento_outra_empresa: boolean | null;
          qualif_outro_decisor: boolean | null;
          qualif_participantes_decisao: string | null;
          qualif_possui_conta_energia: boolean | null;
          qualif_prazo_instalacao: string | null;
          qualif_tipo_cliente: string | null;
          responsavel_id: string | null;
          status: Database["public"]["Enums"]["status_negocio"];
          tarifa_efetiva_kwh: number | null;
          tipo: Database["public"]["Enums"]["tipo_negocio"];
          tipo_sistema: string;
          tipo_telhado: string | null;
          titulo: string;
          unidade_consumidora: string | null;
          updated_at: string;
          valor: number | null;
          valor_conta_energia: number | null;
        };
        SetofOptions: {
          from: "*";
          to: "negocios";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      travar_negocio_solo_autonomo: {
        Args: { p_negocio_id: string };
        Returns: {
          arquivado_em: string | null;
          arquivado_por: string | null;
          autoconsumo_percentual: number | null;
          consumo_estimado_kwh: number | null;
          consumo_medio_kwh: number | null;
          consumo_mensal_kwh: number[] | null;
          contato_id: string;
          created_at: string;
          criado_por: string | null;
          descricao: string | null;
          empresa_id: string;
          endereco_instalacao: string | null;
          estrutura_telhado: string | null;
          etapa_desde: string;
          etapa_id: string;
          fechado_em: string | null;
          fechamento_previsto: string | null;
          fechamento_previsto_em: string | null;
          funil_id: string;
          handoff_origem_id: string | null;
          icms: number | null;
          id: string;
          iluminacao_publica_mensal: number;
          motivo_arquivamento: string | null;
          motivo_perda_detalhe: string | null;
          motivo_perda_id: string | null;
          numero: number;
          origem_id: string | null;
          padrao_cliente: string | null;
          perfil_respondido_em: string | null;
          qualif_busca_financiamento: boolean | null;
          qualif_distribuidora: string | null;
          qualif_e_decisor: boolean | null;
          qualif_forma_pagamento: string | null;
          qualif_imovel_proprio: boolean | null;
          qualif_objetivo: string | null;
          qualif_observacoes: string | null;
          qualif_orcamento_outra_empresa: boolean | null;
          qualif_outro_decisor: boolean | null;
          qualif_participantes_decisao: string | null;
          qualif_possui_conta_energia: boolean | null;
          qualif_prazo_instalacao: string | null;
          qualif_tipo_cliente: string | null;
          responsavel_id: string | null;
          status: Database["public"]["Enums"]["status_negocio"];
          tarifa_efetiva_kwh: number | null;
          tipo: Database["public"]["Enums"]["tipo_negocio"];
          tipo_sistema: string;
          tipo_telhado: string | null;
          titulo: string;
          unidade_consumidora: string | null;
          updated_at: string;
          valor: number | null;
          valor_conta_energia: number | null;
        };
        SetofOptions: {
          from: "*";
          to: "negocios";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      travar_tarefa_setor: {
        Args: { p_tarefa_id: string };
        Returns: {
          cancelada_em: string | null;
          cancelada_por: string | null;
          concluida_em: string | null;
          concluida_por: string | null;
          created_at: string;
          criado_por: string | null;
          descricao: string | null;
          empresa_id: string;
          id: string;
          motivo_cancelamento: string | null;
          negocio_id: string | null;
          obra_id: string | null;
          origem: string;
          prazo: string;
          regra_id: string | null;
          responsavel_id: string | null;
          resposta: string | null;
          setor: Database["public"]["Enums"]["setor_obra"];
          status: string;
          titulo: string;
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "tarefas_setor";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      usar_documento_negocio_engenharia: {
        Args: { p_anexo_id: string; p_caminho: string; p_item_id: string };
        Returns: string;
      };
      validar_anexo_financeiro: {
        Args: { p_caminho: string; p_nome: string; p_obra_id: string; p_tipo: string };
        Returns: undefined;
      };
      validar_dados_orcamento_compra: {
        Args: {
          p_cobertura: string;
          p_entrega: string;
          p_fornecedor: string;
          p_itens: string;
          p_observacao: string;
          p_pagamento: string;
          p_validade: string;
          p_valor: number;
        };
        Returns: undefined;
      };
      validar_dados_pedido_compra: {
        Args: {
          p_categoria: string;
          p_entrega: string;
          p_fornecedor: string;
          p_frete: number;
          p_numero_fornecedor: string;
          p_vencimento: string;
        };
        Returns: undefined;
      };
      validar_entrega_pedido_compra: {
        Args: { p_endereco: string; p_faturar_para: string; p_recebe: string; p_telefone: string };
        Returns: undefined;
      };
      validar_frete_orcamento_compra: {
        Args: { p_frete: number; p_modalidade: string };
        Returns: number;
      };
      validar_material_compra: {
        Args: { p_categoria: string; p_nome: string; p_unidade: string };
        Returns: undefined;
      };
      validar_potencia_material: { Args: { p_potencia_w: number }; Returns: undefined };
      validar_preco_compra: {
        Args: { p_codigo: string; p_data: string; p_fornecedor: string; p_preco: number };
        Returns: undefined;
      };
    };
    Enums: {
      aguardando_obra:
        | "cliente"
        | "fornecedor"
        | "concessionaria"
        | "transportadora"
        | "equipe_campo";
      capacidade_obra: "executar" | "coordenar";
      etapa_checklist_obra:
        | "contrato"
        | "entrada"
        | "projeto_art"
        | "material_comprado"
        | "protocolo"
        | "material_entregue"
        | "instalacao"
        | "vistoria"
        | "conexao"
        | "entrega";
      funcao_participante_obra: "vendedor" | "sdr" | "responsavel" | "apoio" | "substituto";
      marco_obra: "nf_cliente" | "garantia";
      metrica_meta: "receita" | "negocios_ganhos" | "reunioes" | "conversao" | "tarefas_concluidas";
      modelo_cobranca: "por_usuario" | "fixo" | "fixo_mais_usuario";
      modo_distribuicao_leads: "somente_vendedores" | "somente_sdr" | "parcial" | "aleatorio";
      modo_preco_proposta: "sem_preco" | "parcelado" | "avista" | "completo";
      papel_membro: "admin" | "gestor" | "vendedor" | "sdr" | "operacao";
      perfil_gamificacao: "sdr" | "closer" | "cs_farmer";
      periodo_limite_regra: "dia" | "mes";
      produto_plano: "solo" | "pro";
      proposta_bloco_quebra: "auto" | "nova_pagina" | "pagina_exclusiva";
      proposta_modelo_capa: "foto" | "minimalista" | "tecnica";
      proposta_modelo_status: "rascunho" | "publicado" | "arquivado";
      resultado_tarefa:
        | "contato_realizado"
        | "sem_resposta"
        | "numero_invalido"
        | "retornar_depois"
        | "sem_interesse"
        | "realizada"
        | "no_show"
        | "cancelada";
      setor_obra: "comercial" | "compras" | "engenharia" | "operacional" | "administrativo";
      situacao_empresa: "ativa" | "suspensa" | "cancelada";
      status_atribuicao_lead: "pendente" | "aprovada" | "reatribuida" | "expirada";
      status_comissao: "aberta" | "fechada";
      status_contrato: "rascunho" | "aguardando_assinatura" | "assinado";
      status_marco_obra: "pendente" | "concluido" | "nao_se_aplica";
      status_membro: "ativo" | "inativo" | "desligado";
      status_negocio: "aberto" | "ganho" | "perdido";
      status_pagamento_contrato: "pendente" | "confirmado" | "estornado";
      status_resgate: "solicitado" | "aprovado" | "entregue" | "cancelado";
      tipo_calculo_comissao: "percentual" | "multiplicador";
      tipo_componente_kit: "modulo" | "inversor" | "bateria" | "outro";
      tipo_ligacao: "monofasico" | "bifasico" | "trifasico";
      tipo_negocio: "solar" | "eletroposto";
      tipo_pessoa: "pf" | "pj";
      tipo_plano: "gratuito" | "pago";
      tipo_tarefa: "ligacao" | "whatsapp" | "visita" | "reuniao" | "email" | "outro";
      tipo_vendedor: "interno" | "representante";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      aguardando_obra: [
        "cliente",
        "fornecedor",
        "concessionaria",
        "transportadora",
        "equipe_campo",
      ],
      capacidade_obra: ["executar", "coordenar"],
      etapa_checklist_obra: [
        "contrato",
        "entrada",
        "projeto_art",
        "material_comprado",
        "protocolo",
        "material_entregue",
        "instalacao",
        "vistoria",
        "conexao",
        "entrega",
      ],
      funcao_participante_obra: ["vendedor", "sdr", "responsavel", "apoio", "substituto"],
      marco_obra: ["nf_cliente", "garantia"],
      metrica_meta: ["receita", "negocios_ganhos", "reunioes", "conversao", "tarefas_concluidas"],
      modelo_cobranca: ["por_usuario", "fixo", "fixo_mais_usuario"],
      modo_distribuicao_leads: ["somente_vendedores", "somente_sdr", "parcial", "aleatorio"],
      modo_preco_proposta: ["sem_preco", "parcelado", "avista", "completo"],
      papel_membro: ["admin", "gestor", "vendedor", "sdr", "operacao"],
      perfil_gamificacao: ["sdr", "closer", "cs_farmer"],
      periodo_limite_regra: ["dia", "mes"],
      produto_plano: ["solo", "pro"],
      proposta_bloco_quebra: ["auto", "nova_pagina", "pagina_exclusiva"],
      proposta_modelo_capa: ["foto", "minimalista", "tecnica"],
      proposta_modelo_status: ["rascunho", "publicado", "arquivado"],
      resultado_tarefa: [
        "contato_realizado",
        "sem_resposta",
        "numero_invalido",
        "retornar_depois",
        "sem_interesse",
        "realizada",
        "no_show",
        "cancelada",
      ],
      setor_obra: ["comercial", "compras", "engenharia", "operacional", "administrativo"],
      situacao_empresa: ["ativa", "suspensa", "cancelada"],
      status_atribuicao_lead: ["pendente", "aprovada", "reatribuida", "expirada"],
      status_comissao: ["aberta", "fechada"],
      status_contrato: ["rascunho", "aguardando_assinatura", "assinado"],
      status_marco_obra: ["pendente", "concluido", "nao_se_aplica"],
      status_membro: ["ativo", "inativo", "desligado"],
      status_negocio: ["aberto", "ganho", "perdido"],
      status_pagamento_contrato: ["pendente", "confirmado", "estornado"],
      status_resgate: ["solicitado", "aprovado", "entregue", "cancelado"],
      tipo_calculo_comissao: ["percentual", "multiplicador"],
      tipo_componente_kit: ["modulo", "inversor", "bateria", "outro"],
      tipo_ligacao: ["monofasico", "bifasico", "trifasico"],
      tipo_negocio: ["solar", "eletroposto"],
      tipo_pessoa: ["pf", "pj"],
      tipo_plano: ["gratuito", "pago"],
      tipo_tarefa: ["ligacao", "whatsapp", "visita", "reuniao", "email", "outro"],
      tipo_vendedor: ["interno", "representante"],
    },
  },
} as const;
