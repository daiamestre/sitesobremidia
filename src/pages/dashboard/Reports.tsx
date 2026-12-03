import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useScreens } from "@/hooks/useScreens";
import { useAuth } from "@/contexts/AuthContext";
import {
    FileText,
    Download,
    FileDown,
    Monitor,
    Calendar,
    Loader2,
    ChevronRight,
    Database
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { fetchPlaybackStats, statsWindow, type StatsPeriod } from "@/lib/playbackStats";

/** Linha de prova de exibição (tabela playback_logs, gravada pelo Player). */
export interface ExibicaoLinha {
    id: string;
    started_at: string | null;
    ended_at: string | null;
    duracao_segundos: number | null;
    duration: number | null;
    media_id: string | null;
    resultado: string | null;
    /** Player web grava status (completed/failed) e deixa resultado vazio */
    status?: string | null;
    signature: string | null;
}

export const LIMITE_EXPORTACAO = 10000;
const TAMANHO_PAGINA = 1000;

const csvCampo = (v: unknown) => {
    const t = v == null ? "" : String(v);
    return /[";\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
};
const dataHora = (iso: string | null) =>
    iso ? new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "";
const duracaoDe = (l: ExibicaoLinha): number | null => {
    const d = l.duracao_segundos ?? l.duration;
    if (d != null) return Number(d);
    if (l.started_at && l.ended_at) {
        return Math.max(0, Math.round((Date.parse(l.ended_at) - Date.parse(l.started_at)) / 1000));
    }
    return null;
};

/** Cabeçalho + linhas do relatório de exibições (mesmas colunas no CSV e no PDF). */
export function tabelaExibicoes(
    linhas: ExibicaoLinha[],
    nomes: Record<string, string>,
): { cabecalho: string[]; corpo: string[][] } {
    return {
        cabecalho: ["Início", "Fim", "Duração (s)", "Mídia", "Resultado", "Assinatura"],
        corpo: linhas.map((l) => [
            dataHora(l.started_at),
            dataHora(l.ended_at),
            duracaoDe(l)?.toString() ?? "",
            (l.media_id && nomes[l.media_id]) || l.media_id || "",
            l.resultado ?? l.status ?? "",
            l.signature ? "sim" : "não",
        ]),
    };
}

/** CSV (separador ";" e BOM para abrir certo no Excel). */
export function csvExibicoes(linhas: ExibicaoLinha[], nomes: Record<string, string>): string {
    const { cabecalho, corpo } = tabelaExibicoes(linhas, nomes);
    return "﻿" + [cabecalho, ...corpo].map((r) => r.map(csvCampo).join(";")).join("\r\n");
}

const PERIODOS: Array<{ id: StatsPeriod; rotulo: string }> = [
    { id: "today", rotulo: "Hoje" },
    { id: "week", rotulo: "7 dias" },
    { id: "month", rotulo: "30 dias" },
];

function baixar(conteudo: Blob, nome: string) {
    const url = URL.createObjectURL(conteudo);
    const a = document.createElement("a");
    a.href = url;
    a.download = nome;
    a.click();
    URL.revokeObjectURL(url);
}

interface AuditFile {
    name: string;
    id: string;
    created_at: string;
    size: number;
}

export default function Reports() {
    const { user } = useAuth();
    const { screens, loading: loadingScreens } = useScreens(user?.id);
    const [selectedScreen, setSelectedScreen] = useState<string | null>(null);
    const [files, setFiles] = useState<AuditFile[]>([]);
    const [loadingFiles, setLoadingFiles] = useState(false);
    const [periodo, setPeriodo] = useState<StatsPeriod>("week");
    const [totalPeriodo, setTotalPeriodo] = useState<number | null>(null);
    const [ultimas, setUltimas] = useState<ExibicaoLinha[]>([]);
    const [nomesMidia, setNomesMidia] = useState<Record<string, string>>({});
    const [carregandoExib, setCarregandoExib] = useState(false);
    const [exportando, setExportando] = useState<"csv" | "pdf" | null>(null);

    const telaSel = screens.find((s) => s.id === selectedScreen) ?? null;
    // O Player grava screen_id como o id da tela ou como o código (custom_id): procura pelos dois.
    const idsDaTela = telaSel ? ([telaSel.id, telaSel.custom_id].filter(Boolean) as string[]) : [];

    // Fetch files when a screen is selected
    useEffect(() => {
        if (selectedScreen) {
            fetchFiles(selectedScreen);
        }
    }, [selectedScreen]);

    const resolverNomes = async (linhas: ExibicaoLinha[]) => {
        const ids = [...new Set(linhas.map((l) => l.media_id).filter(Boolean))] as string[];
        const faltam = ids.filter((id) => !nomesMidia[id]);
        if (faltam.length === 0) return nomesMidia;
        const novos: Record<string, string> = { ...nomesMidia };
        try {
            for (let i = 0; i < faltam.length; i += 200) {
                const { data } = await supabase.from("media").select("id, name").in("id", faltam.slice(i, i + 200));
                for (const m of (data ?? []) as Array<{ id: string; name: string }>) novos[m.id] = m.name;
            }
        } catch {
            /* sem nome: mostra o id da mídia */
        }
        setNomesMidia(novos);
        return novos;
    };

    const buscarExibicoes = async (limite: number): Promise<ExibicaoLinha[]> => {
        const { start, end } = statsWindow(periodo, new Date());
        const todas: ExibicaoLinha[] = [];
        for (let de = 0; de < limite; de += TAMANHO_PAGINA) {
            const ate = Math.min(de + TAMANHO_PAGINA, limite) - 1;
            const { data, error } = await supabase
                .from("playback_logs")
                .select("id, started_at, ended_at, duracao_segundos, duration, media_id, resultado, status, signature")
                .in("screen_id", idsDaTela)
                .gte("started_at", start.toISOString())
                .lt("started_at", end.toISOString())
                .order("started_at", { ascending: false })
                .range(de, ate);
            if (error) throw error;
            todas.push(...((data ?? []) as unknown as ExibicaoLinha[]));
            if (!data || data.length < ate - de + 1) break;
        }
        return todas;
    };

    // Exibições reais da tela no período: total contado no banco (fn_playback_stats) + últimas linhas da prova.
    useEffect(() => {
        if (!telaSel) return;
        let vivo = true;
        setCarregandoExib(true);
        (async () => {
            try {
                const [pontos, linhas] = await Promise.all([
                    fetchPlaybackStats(telaSel.id, periodo).catch(() => null),
                    buscarExibicoes(50),
                ]);
                if (!vivo) return;
                setTotalPeriodo(pontos ? pontos.reduce((s, p) => s + p.value, 0) : null);
                setUltimas(linhas);
                await resolverNomes(linhas);
            } catch (e) {
                console.error("Erro ao carregar exibições:", e);
                if (vivo) {
                    setUltimas([]);
                    setTotalPeriodo(null);
                }
            } finally {
                if (vivo) setCarregandoExib(false);
            }
        })();
        return () => {
            vivo = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedScreen, periodo, telaSel?.custom_id]);

    const exportarExibicoes = async (formato: "csv" | "pdf") => {
        if (!telaSel) return;
        setExportando(formato);
        try {
            const linhas = await buscarExibicoes(LIMITE_EXPORTACAO);
            if (linhas.length === 0) {
                toast.info("Nenhuma exibição registrada neste período.");
                return;
            }
            const nomes = await resolverNomes(linhas);
            const rotulo = PERIODOS.find((p) => p.id === periodo)?.rotulo ?? "";
            const cortado = linhas.length >= LIMITE_EXPORTACAO;
            const base = `exibicoes_${(telaSel.name || telaSel.id).replace(/[^\w-]+/g, "_")}_${new Date().toISOString().slice(0, 10)}`;
            if (formato === "csv") {
                baixar(new Blob([csvExibicoes(linhas, nomes)], { type: "text/csv;charset=utf-8" }), `${base}.csv`);
            } else {
                const { cabecalho, corpo } = tabelaExibicoes(linhas, nomes);
                const doc = new jsPDF();
                doc.setFillColor(30, 41, 59);
                doc.rect(0, 0, 210, 40, "F");
                doc.setTextColor(255, 255, 255);
                doc.setFontSize(18);
                doc.text("Relatório de Exibições (prova de exibição)", 15, 18);
                doc.setFontSize(10);
                doc.text(`Tela: ${telaSel.name}${telaSel.location ? ` — ${telaSel.location}` : ""}`, 15, 28);
                doc.text(
                    `Período: ${rotulo} · ${linhas.length} exibição(ões)${cortado ? " — mais recentes (limite do arquivo)" : ""}`,
                    15,
                    34,
                );
                autoTable(doc, {
                    head: [cabecalho],
                    body: corpo,
                    startY: 48,
                    theme: "striped",
                    headStyles: { fillColor: [30, 41, 59] },
                    styles: { fontSize: 7 },
                });
                doc.save(`${base}.pdf`);
            }
            toast.success(cortado ? `Exportadas as ${LIMITE_EXPORTACAO} exibições mais recentes.` : "Relatório gerado.");
        } catch (e) {
            console.error(e);
            toast.error("Erro ao gerar o relatório de exibições");
        } finally {
            setExportando(null);
        }
    };

    const fetchFiles = async (screenId: string) => {
        setLoadingFiles(true);
        try {
            // Storage bucket 'audit_logs' (pasta = id da tela). Só dono/administrador lista (20261295).
            const { data, error } = await supabase.storage
                .from("audit_logs")
                .list(screenId, {
                    limit: 100,
                    offset: 0,
                    sortBy: { column: "name", order: "desc" },
                });

            if (error) throw error;

            setFiles(data.map(f => ({
                name: f.name,
                id: f.id,
                created_at: f.created_at,
                size: f.metadata?.size || 0
            })));
        } catch (error) {
            // Sem acesso ao balde = sem arquivos; a prova de exibição real está acima.
            console.warn("Arquivos de auditoria indisponíveis:", error);
            setFiles([]);
        } finally {
            setLoadingFiles(false);
        }
    };

    const downloadCSV = async (screenId: string, fileName: string) => {
        try {
            const { data, error } = await supabase.storage
                .from("audit_logs")
                .download(`${screenId}/${fileName}`);

            if (error) throw error;
            baixar(data, fileName);
        } catch (error) {
            toast.error("Erro ao baixar CSV");
        }
    };

    const exportPDF = async (screenId: string, fileName: string) => {
        try {
            const { data, error } = await supabase.storage
                .from("audit_logs")
                .download(`${screenId}/${fileName}`);

            if (error) throw error;

            const text = await data.text();
            const lines = text.split("\n");
            const header = lines[0].split(";");
            const body = lines.slice(1).map(line => line.split(";")).filter(row => row.length > 1);

            const doc = new jsPDF();
            doc.setFillColor(30, 41, 59);
            doc.rect(0, 0, 210, 40, "F");
            doc.setTextColor(255, 255, 255);
            doc.setFontSize(22);
            doc.text("Relatório de Auditoria", 15, 20);
            doc.setFontSize(10);
            doc.text(`Player: ${screens.find(s => s.id === screenId)?.name || screenId}`, 15, 30);
            doc.text(`Arquivo: ${fileName}`, 15, 35);

            autoTable(doc, {
                head: [header],
                body: body,
                startY: 50,
                theme: "striped",
                headStyles: { fillColor: [30, 41, 59] },
                styles: { fontSize: 8 },
            });

            doc.save(fileName.replace(".csv", ".pdf"));
            toast.success("PDF gerado com sucesso!");
        } catch (error) {
            console.error(error);
            toast.error("Erro ao gerar PDF");
        }
    };

    if (loadingScreens) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader2 className="animate-spin h-8 w-8 text-primary" />
            </div>
        );
    }

    return (
        <div className="space-y-6 animate-fade-in">
            <div>
                <h1 className="text-3xl font-display font-bold">Relatórios de Auditoria</h1>
                <p className="text-muted-foreground">Exibições reais (prova de exibição) por tela, com exportação em CSV e PDF.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Screens List */}
                <div className="space-y-4">
                    <h2 className="text-lg font-semibold flex items-center gap-2">
                        <Monitor className="h-5 w-5" />
                        Dispositivos
                    </h2>
                    {screens.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma tela cadastrada.</p>}
                    <div className="space-y-2 max-h-[600px] overflow-y-auto pr-2">
                        {screens.map((screen) => (
                            <Card
                                key={screen.id}
                                className={`cursor-pointer border transition-all ${selectedScreen === screen.id ? 'border-primary ring-1 ring-primary' : 'hover:border-primary/50'}`}
                                onClick={() => setSelectedScreen(screen.id)}
                            >
                                <CardContent className="p-4 flex items-center justify-between">
                                    <div className="flex flex-col">
                                        <span className="font-medium">{screen.name}</span>
                                        <span className="text-xs text-muted-foreground uppercase">{screen.location || "Sem local"}</span>
                                    </div>
                                    <ChevronRight className={`h-4 w-4 transition-transform ${selectedScreen === screen.id ? 'translate-x-1 text-primary' : ''}`} />
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </div>

                {/* Reports Content */}
                <div className="md:col-span-2 space-y-4">
                    {!selectedScreen ? (
                        <Card className="h-full flex flex-col items-center justify-center p-12 text-center border-dashed border-2">
                            <Database className="h-12 w-12 text-muted-foreground/30 mb-4" />
                            <CardTitle className="text-xl text-muted-foreground">Selecione um Player</CardTitle>
                            <CardDescription>Selecione um dispositivo à esquerda para ver as exibições registradas.</CardDescription>
                        </Card>
                    ) : (
                        <>
                            <Card data-testid="exibicoes-reais">
                                <CardHeader>
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                        <div>
                                            <CardTitle>Exibições de {telaSel?.name}</CardTitle>
                                            <CardDescription>Registradas pelo player (playback_logs). Total contado no banco.</CardDescription>
                                        </div>
                                        <div className="flex gap-1">
                                            {PERIODOS.map((p) => (
                                                <Button
                                                    key={p.id}
                                                    size="sm"
                                                    variant={periodo === p.id ? "default" : "outline"}
                                                    onClick={() => setPeriodo(p.id)}
                                                >
                                                    {p.rotulo}
                                                </Button>
                                            ))}
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    {carregandoExib ? (
                                        <div className="flex items-center justify-center h-24">
                                            <Loader2 className="animate-spin h-6 w-6 text-primary" />
                                        </div>
                                    ) : (
                                        <>
                                            <div className="flex flex-wrap items-center justify-between gap-3">
                                                <div>
                                                    <p className="text-3xl font-bold" data-testid="total-exibicoes">
                                                        {totalPeriodo == null ? "—" : totalPeriodo.toLocaleString("pt-BR")}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground">
                                                        {totalPeriodo == null ? "Total indisponível agora" : "exibições no período"}
                                                    </p>
                                                </div>
                                                <div className="flex gap-2">
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        className="gap-2"
                                                        disabled={!!exportando || ultimas.length === 0}
                                                        onClick={() => exportarExibicoes("csv")}
                                                        data-testid="exportar-csv"
                                                    >
                                                        {exportando === "csv" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                                                        CSV
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        className="gap-2 gradient-primary"
                                                        disabled={!!exportando || ultimas.length === 0}
                                                        onClick={() => exportarExibicoes("pdf")}
                                                        data-testid="exportar-pdf"
                                                    >
                                                        {exportando === "pdf" ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}
                                                        PDF
                                                    </Button>
                                                </div>
                                            </div>
                                            {ultimas.length === 0 ? (
                                                <p className="text-sm text-muted-foreground italic text-center py-6">
                                                    Nenhuma exibição registrada para esta tela no período.
                                                </p>
                                            ) : (
                                                <div className="divide-y text-sm max-h-80 overflow-y-auto">
                                                    {ultimas.map((l) => (
                                                        <div key={l.id} className="py-2 flex items-center justify-between gap-3">
                                                            <span className="truncate">
                                                                {(l.media_id && nomesMidia[l.media_id]) || l.media_id || "Mídia sem identificação"}
                                                            </span>
                                                            <span className="text-xs text-muted-foreground whitespace-nowrap">
                                                                {dataHora(l.started_at)} · {duracaoDe(l) ?? "—"}s
                                                                {(() => { const r = l.resultado ?? l.status; return r && !["SUCCESS", "completed"].includes(r) ? ` · ${r}` : ""; })()}
                                                            </span>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </>
                                    )}
                                </CardContent>
                            </Card>

                            <Card className="min-h-[200px]">
                                <CardHeader>
                                    <div className="flex justify-between items-center">
                                        <div>
                                            <CardTitle>Arquivos de auditoria</CardTitle>
                                            <CardDescription>Arquivos enviados pelo dispositivo Android (quando houver).</CardDescription>
                                        </div>
                                        <Badge variant="outline" className="bg-primary/5">
                                            {files.length} Arquivos
                                        </Badge>
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    {loadingFiles ? (
                                        <div className="flex items-center justify-center h-32">
                                            <Loader2 className="animate-spin h-6 w-6 text-primary" />
                                        </div>
                                    ) : files.length === 0 ? (
                                        <div className="text-center py-8">
                                            <Calendar className="h-10 w-10 text-muted-foreground/20 mx-auto mb-2" />
                                            <p className="text-muted-foreground italic">Nenhum arquivo de auditoria para este dispositivo.</p>
                                        </div>
                                    ) : (
                                        <div className="divide-y">
                                            {files.map((file) => (
                                                <div key={file.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 group">
                                                    <div className="flex items-center gap-3">
                                                        <div className="p-2 rounded-md bg-muted group-hover:bg-primary/10 transition-colors">
                                                            <FileText className="h-5 w-5 text-muted-foreground group-hover:text-primary" />
                                                        </div>
                                                        <div className="flex flex-col">
                                                            <span className="text-sm font-medium">{file.name}</span>
                                                            <span className="text-xs text-muted-foreground">
                                                                {new Date(file.created_at).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            className="gap-2"
                                                            onClick={() => downloadCSV(selectedScreen, file.name)}
                                                        >
                                                            <Download className="h-4 w-4" />
                                                            CSV
                                                        </Button>
                                                        <Button
                                                            variant="default"
                                                            size="sm"
                                                            className="gap-2 gradient-primary"
                                                            onClick={() => exportPDF(selectedScreen, file.name)}
                                                        >
                                                            <FileDown className="h-4 w-4" />
                                                            PDF
                                                        </Button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
