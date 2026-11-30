import React, { useState, useEffect } from 'react';
import { 
  addDoc, 
  onSnapshot, 
  query, 
  orderBy, 
  deleteDoc, 
  doc, 
  setDoc,
  Timestamp 
} from 'firebase/firestore';
import { transacoesCol, metaDocRef, db } from './firebase';
import { 
  Lock, 
  Unlock, 
  ShieldCheck,
  SlidersHorizontal, 
  Plus, 
  Trash2, 
  X, 
  Wallet, 
  AlertCircle,
  User,
  Users,
  Search,
  BarChart3,
  Fuel,
  Bus,
  ShoppingCart,
  Coffee,
  Film,
  FileText,
  CreditCard,
  CheckCircle2,
  Calendar,
  Layers
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  Cell
} from 'recharts';

interface Gasto {
  id: string;
  categoria: string;
  descricao: string;
  valor: number;
  autor: string;
  data: any;
}

interface Metas {
  [categoria: string]: number;
}

const DEFAULT_METAS: Metas = {
  Gasolina: 400,
  Transporte: 150,
  Alimentação: 1200,
  Lanche: 200,
  Entretenimento: 300,
  Contas: 300
};

const CATEGORIAS = [
  'Gasolina',
  'Transporte',
  'Alimentação',
  'Lanche',
  'Entretenimento',
  'Contas'
];

const AUTORES = ['Legends', 'Nandaii', 'Ambos'];

const CATEGORIA_ICONS: Record<string, (props: { className?: string }) => React.JSX.Element> = {
  Gasolina: (props) => <Fuel {...props} />,
  Transporte: (props) => <Bus {...props} />,
  Alimentação: (props) => <ShoppingCart {...props} />,
  Lanche: (props) => <Coffee {...props} />,
  Entretenimento: (props) => <Film {...props} />,
  Contas: (props) => <FileText {...props} />
};

const SENHA_SECRETA = '2211';

export default function App() {
  const [autorizado, setAutorizado] = useState<boolean>(() => {
    return localStorage.getItem('acesso_autorizado') === 'true';
  });
  const [senhaInput, setSenhaInput] = useState('');
  const [msgErroSenha, setMsgErroSenha] = useState(false);

  // Metas & Gastos state
  const [metas, setMetas] = useState<Metas>(DEFAULT_METAS);
  const [tempMetas, setTempMetas] = useState<Metas>(DEFAULT_METAS);
  const [gastos, setGastos] = useState<Gasto[]>([]);
  const [carregandoGastos, setCarregandoGastos] = useState(true);
  const [modalMetasAberto, setModalMetasAberto] = useState(false);
  const [salvandoMetas, setSalvandoMetas] = useState(false);
  const [avisoMsg, setAvisoMsg] = useState<string | null>(null);

  // Form state
  const [formCategoria, setFormCategoria] = useState<string>('Gasolina');
  const [formDescricao, setFormDescricao] = useState<string>('');
  const [formValor, setFormValor] = useState<string>('');
  const [formAutor, setFormAutor] = useState<string>('Legends');
  const [submetendoGasto, setSubmetendoGasto] = useState(false);
  const [deletandoId, setDeletandoId] = useState<string | null>(null);

  // Filter & Search
  const [filtroAutor, setFiltroAutor] = useState<string>('Todos');
  const [filtroCategoria, setFiltroCategoria] = useState<string>('Todas');
  const [termoBusca, setTermoBusca] = useState<string>('');
  const [modoGrafico, setModoGrafico] = useState<'comparativo' | 'apenas_gastos'>('comparativo');

  // Validar Senha
  const validarSenha = () => {
    if (senhaInput.trim() === SENHA_SECRETA) {
      localStorage.setItem('acesso_autorizado', 'true');
      setMsgErroSenha(false);
      setAutorizado(true);
      setSenhaInput('');
    } else {
      setMsgErroSenha(true);
    }
  };

  // Bloquear Painel
  const bloquearPainel = () => {
    localStorage.removeItem('acesso_autorizado');
    setAutorizado(false);
    setSenhaInput('');
    setMsgErroSenha(false);
  };

  // Carregar dados do Firestore quando autorizado
  useEffect(() => {
    if (!autorizado) return;

    // Recuperar metas locais salvas como fallback
    const savedLocalMetas = localStorage.getItem('metas_backup');
    if (savedLocalMetas) {
      try {
        setMetas(JSON.parse(savedLocalMetas));
        setTempMetas(JSON.parse(savedLocalMetas));
      } catch (e) {
        console.error(e);
      }
    }

    // Listener de Metas
    const unsubMetas = onSnapshot(
      metaDocRef,
      (docSnap) => {
        if (docSnap.exists()) {
          const dados = docSnap.data() as Metas;
          const merged = { ...DEFAULT_METAS, ...dados };
          setMetas(merged);
          setTempMetas(merged);
          localStorage.setItem('metas_backup', JSON.stringify(merged));
        } else {
          setDoc(metaDocRef, DEFAULT_METAS).catch((err) => {
            console.warn('Gravação de metas iniciais no Firestore:', err.message);
          });
        }
      },
      (err) => {
        console.warn('Aviso no Firestore Metas:', err.message);
        setAvisoMsg('Modo sincronizado em cache local. Sincronização remota pendente de regras.');
      }
    );

    // Listener de Gastos ordenados por data desc
    const q = query(transacoesCol, orderBy('data', 'desc'));
    const unsubGastos = onSnapshot(
      q,
      (snapshot) => {
        const lista: Gasto[] = [];
        snapshot.forEach((docItem) => {
          const data = docItem.data();
          lista.push({
            id: docItem.id,
            categoria: data.categoria || 'Contas',
            descricao: data.descricao || '',
            valor: Number(data.valor) || 0,
            autor: data.autor || 'Ambos',
            data: data.data
          });
        });
        setGastos(lista);
        localStorage.setItem('gastos_backup', JSON.stringify(lista));
        setCarregandoGastos(false);
      },
      (err) => {
        console.warn('Aviso no Firestore Gastos:', err.message);
        const savedLocalGastos = localStorage.getItem('gastos_backup');
        if (savedLocalGastos) {
          try {
            setGastos(JSON.parse(savedLocalGastos));
          } catch (e) {
            console.error(e);
          }
        }
        setCarregandoGastos(false);
        setAvisoMsg('Conexão remota em contingência. Dados preservados localmente.');
      }
    );

    return () => {
      unsubMetas();
      unsubGastos();
    };
  }, [autorizado]);

  // Alternar modal de metas
  const alternarMetas = () => {
    if (!modalMetasAberto) {
      setTempMetas({ ...metas });
    }
    setModalMetasAberto(!modalMetasAberto);
  };

  // Guardar Metas
  const guardarMetas = async () => {
    setSalvandoMetas(true);
    const novasMetas = { ...tempMetas };
    
    setMetas(novasMetas);
    localStorage.setItem('metas_backup', JSON.stringify(novasMetas));

    try {
      await setDoc(metaDocRef, novasMetas);
    } catch (err: any) {
      console.warn('Aviso ao salvar metas no Firestore:', err.message);
    } finally {
      setSalvandoMetas(false);
      setModalMetasAberto(false);
    }
  };

  // Adicionar despesa
  const adicionarDespesa = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(formValor.replace(',', '.'));
    if (isNaN(val) || val <= 0) {
      alert('Informe um valor monetário válido.');
      return;
    }
    if (!formDescricao.trim()) {
      alert('Informe uma descrição para o lançamento.');
      return;
    }

    setSubmetendoGasto(true);
    const novaDespesa = {
      categoria: formCategoria,
      descricao: formDescricao.trim(),
      valor: val,
      autor: formAutor,
      data: new Date()
    };

    try {
      await addDoc(transacoesCol, novaDespesa);
      setFormDescricao('');
      setFormValor('');
    } catch (err: any) {
      console.warn('Aviso ao registrar gasto no Firestore:', err.message);
      const fakeId = 'local_' + Date.now();
      const novoItem: Gasto = {
        id: fakeId,
        ...novaDespesa,
        data: new Date().toISOString()
      };
      setGastos((prev) => [novoItem, ...prev]);
      setFormDescricao('');
      setFormValor('');
    } finally {
      setSubmetendoGasto(false);
    }
  };

  // Remover gasto
  const removerGasto = async (id: string) => {
    setDeletandoId(id);
    try {
      if (id.startsWith('local_')) {
        setGastos((prev) => prev.filter((item) => item.id !== id));
      } else {
        await deleteDoc(doc(db, 'gastos', id));
      }
    } catch (err: any) {
      console.error('Erro ao remover registro:', err);
      setGastos((prev) => prev.filter((item) => item.id !== id));
    } finally {
      setDeletandoId(null);
    }
  };

  // Cálculos de totais por categoria
  const totalPorCategoria: Record<string, number> = {};
  CATEGORIAS.forEach((cat) => {
    totalPorCategoria[cat] = 0;
  });

  gastos.forEach((item) => {
    if (totalPorCategoria[item.categoria] !== undefined) {
      totalPorCategoria[item.categoria] += item.valor;
    } else {
      totalPorCategoria[item.categoria] = item.valor;
    }
  });

  const totalEstipuladoGeral = Object.values(metas).reduce((acc, v) => acc + (Number(v) || 0), 0);
  const totalGastoGeral = gastos.reduce((acc, v) => acc + (Number(v.valor) || 0), 0);
  const saldoRestanteGeral = totalEstipuladoGeral - totalGastoGeral;
  const porcentagemGeral = totalEstipuladoGeral > 0 ? (totalGastoGeral / totalEstipuladoGeral) * 100 : 0;

  // Totais por autor
  const totalLegends = gastos
    .filter((item) => item.autor === 'Legends')
    .reduce((acc, item) => acc + (Number(item.valor) || 0), 0);

  const totalNandaii = gastos
    .filter((item) => item.autor === 'Nandaii')
    .reduce((acc, item) => acc + (Number(item.valor) || 0), 0);

  const totalAmbos = gastos
    .filter((item) => item.autor === 'Ambos')
    .reduce((acc, item) => acc + (Number(item.valor) || 0), 0);

  const qtdLegends = gastos.filter((item) => item.autor === 'Legends').length;
  const qtdNandaii = gastos.filter((item) => item.autor === 'Nandaii').length;
  const qtdAmbos = gastos.filter((item) => item.autor === 'Ambos').length;

  const pctLegends = totalGastoGeral > 0 ? (totalLegends / totalGastoGeral) * 100 : 0;
  const pctNandaii = totalGastoGeral > 0 ? (totalNandaii / totalGastoGeral) * 100 : 0;
  const pctAmbos = totalGastoGeral > 0 ? (totalAmbos / totalGastoGeral) * 100 : 0;

  // Dados para o Recharts (Minimalista Monocromático)
  const dadosGrafico = CATEGORIAS.map((cat) => {
    const gasto = totalPorCategoria[cat] || 0;
    const meta = metas[cat] || 0;
    const porcentagem = meta > 0 ? (gasto / meta) * 100 : 0;

    // Escala monocromática profissional:
    // Abaixo da meta: cinza médio grafite (#52525B)
    // Próximo da meta: grafite escuro (#27272A)
    // Acima da meta: preto absoluto com ênfase (#09090B)
    let statusCor = '#71717A'; // zinc-500
    if (porcentagem > 100) statusCor = '#09090B'; // zinc-950
    else if (porcentagem > 75) statusCor = '#27272A'; // zinc-800

    return {
      categoria: cat,
      gasto: Number(gasto.toFixed(2)),
      meta: Number(meta.toFixed(2)),
      saldo: Number((meta - gasto).toFixed(2)),
      porcentagem: Number(porcentagem.toFixed(0)),
      statusCor
    };
  });

  const maiorGasto = [...dadosGrafico].sort((a, b) => b.gasto - a.gasto)[0];

  // Tooltip customizado do Recharts (Estilo Executivo)
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const dataItem = payload[0].payload;
      return (
        <div className="bg-zinc-950 text-zinc-100 p-3 rounded-lg shadow-xl border border-zinc-800 text-xs space-y-1.5 min-w-44 z-50">
          <p className="font-semibold text-xs tracking-wider uppercase text-zinc-400 border-b border-zinc-800 pb-1">
            {dataItem.categoria}
          </p>
          <div className="flex justify-between items-center text-zinc-300">
            <span>Gasto Realizado:</span>
            <span className="font-mono font-medium tabular-nums text-white">
              R$ {dataItem.gasto.toFixed(2)}
            </span>
          </div>
          <div className="flex justify-between items-center text-zinc-400">
            <span>Meta Orçada:</span>
            <span className="font-mono tabular-nums text-zinc-300">
              R$ {dataItem.meta.toFixed(2)}
            </span>
          </div>
          <div className="flex justify-between items-center pt-1 border-t border-zinc-800 text-zinc-300">
            <span>Saldo:</span>
            <span className={`font-mono font-medium tabular-nums ${dataItem.saldo < 0 ? 'text-zinc-400 underline' : 'text-zinc-100'}`}>
              R$ {dataItem.saldo.toFixed(2)}
            </span>
          </div>
          <div className="text-[11px] text-zinc-400 pt-0.5 flex justify-between">
            <span>Execução:</span>
            <span className="font-mono tabular-nums font-semibold text-zinc-200">
              {dataItem.porcentagem}%
            </span>
          </div>
        </div>
      );
    }
    return null;
  };

  // Filtragem de gastos
  const gastosFiltrados = gastos.filter((item) => {
    const matchAutor = filtroAutor === 'Todos' || item.autor === filtroAutor;
    const matchCategoria = filtroCategoria === 'Todas' || item.categoria === filtroCategoria;
    const matchBusca =
      termoBusca === '' ||
      item.descricao.toLowerCase().includes(termoBusca.toLowerCase()) ||
      item.categoria.toLowerCase().includes(termoBusca.toLowerCase()) ||
      item.autor.toLowerCase().includes(termoBusca.toLowerCase());
    return matchAutor && matchCategoria && matchBusca;
  });

  // Formatar data
  const formatarData = (dataVal: any) => {
    if (!dataVal) return '';
    try {
      let d: Date;
      if (dataVal instanceof Timestamp) {
        d = dataVal.toDate();
      } else if (dataVal?.seconds) {
        d = new Date(dataVal.seconds * 1000);
      } else {
        d = new Date(dataVal);
      }
      return d.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return '';
    }
  };

  // Tela de Autenticação Corporativa (Minimalista Monocromática)
  if (!autorizado) {
    return (
      <main className="min-h-screen bg-zinc-100 flex items-center justify-center p-4 antialiased">
        <div 
          id="tela-bloqueio" 
          className="w-full max-w-sm bg-white p-7 sm:p-8 rounded-xl shadow-sm border border-zinc-200 text-center transition-all"
        >
          <div className="w-12 h-12 bg-zinc-900 text-white rounded-lg flex items-center justify-center mx-auto mb-4 shadow-sm">
            <ShieldCheck className="w-6 h-6 stroke-[1.75]" />
          </div>
          
          <h2 className="text-lg font-semibold tracking-tight text-zinc-900 mb-1">
            Autenticação de Segurança
          </h2>
          <p className="text-xs text-zinc-500 mb-6 leading-relaxed">
            Informe a credencial corporativa para liberar o acesso ao controle financeiro.
          </p>

          <form 
            onSubmit={(e) => {
              e.preventDefault();
              validarSenha();
            }} 
            className="space-y-4"
          >
            <div>
              <input
                type="password"
                id="campo-senha"
                placeholder="••••"
                autoComplete="current-password"
                value={senhaInput}
                onChange={(e) => {
                  setSenhaInput(e.target.value);
                  if (msgErroSenha) setMsgErroSenha(false);
                }}
                className="w-full px-4 py-2.5 border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-zinc-900 focus:border-zinc-900 text-center tracking-[0.3em] text-lg font-mono placeholder:tracking-normal placeholder:font-sans placeholder:text-zinc-400 bg-white transition"
                autoFocus
              />
              {msgErroSenha && (
                <p id="msg-erro" className="text-xs text-zinc-800 font-medium mt-2 flex items-center justify-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 text-zinc-700" />
                  <span>Credencial incorreta. Verifique os dados e tente novamente.</span>
                </p>
              )}
            </div>

            <button
              type="submit"
              className="w-full bg-zinc-900 hover:bg-zinc-800 active:scale-[0.99] text-white font-medium py-2.5 rounded-lg text-xs tracking-wide transition shadow-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Acessar Painel</span>
            </button>
          </form>
          
          <div className="mt-6 pt-4 border-t border-zinc-100 flex items-center justify-center text-[11px] text-zinc-400">
            <span>Sistema Orçamentário • Sessão Criptografada</span>
          </div>
        </div>
      </main>
    );
  }

  // Painel Principal Executivo
  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 antialiased p-3 sm:p-6 pb-16 font-sans">
      <div id="painel-gastos" className="max-w-4xl mx-auto space-y-5 sm:space-y-6">

        {/* Topo: Cabeçalho Executivo e Ações */}
        <header className="bg-white px-5 py-4 rounded-xl shadow-xs border border-zinc-200 flex flex-wrap justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-zinc-900 text-white flex items-center justify-center shrink-0">
              <CreditCard className="w-4 h-4 stroke-[1.75]" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-semibold tracking-tight text-zinc-900 leading-tight">
                Gestão Orçamentária
              </h1>
              <p className="text-xs text-zinc-500">Acompanhamento e controle financeiro mensal</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end pt-2 sm:pt-0 border-t sm:border-t-0 border-zinc-100">
            <button
              id="btn-metas"
              onClick={alternarMetas}
              className="text-xs bg-white hover:bg-zinc-50 text-zinc-800 font-medium px-3 py-2 rounded-lg border border-zinc-300 transition flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-zinc-600" />
              <span>Ajustar Metas</span>
            </button>
            <button
              onClick={bloquearPainel}
              className="text-xs text-zinc-500 hover:text-zinc-900 px-2.5 py-2 rounded-lg transition flex items-center gap-1.5 cursor-pointer hover:bg-zinc-100"
              title="Encerrar sessão protegida"
            >
              <Lock className="w-3.5 h-3.5 text-zinc-500" />
              <span>Bloquear</span>
            </button>
          </div>
        </header>

        {/* Aviso de contingência do Firestore */}
        {avisoMsg && (
          <div className="bg-zinc-100 border border-zinc-300 text-zinc-800 px-4 py-2.5 rounded-lg text-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-zinc-600 shrink-0" />
              <span>{avisoMsg}</span>
            </div>
            <button 
              onClick={() => setAvisoMsg(null)}
              className="text-zinc-500 hover:text-zinc-800 p-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Visão Geral do Mês (Executive KPI Card) */}
        <section className="bg-zinc-900 text-white p-5 rounded-xl shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
            <div className="flex items-center gap-2">
              <Wallet className="w-4 h-4 text-zinc-400 stroke-[1.75]" />
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                Resumo Consolidado do Período
              </span>
            </div>
            <span className="text-xs font-mono tabular-nums px-2.5 py-0.5 rounded border border-zinc-700 bg-zinc-800/80 text-zinc-200">
              {porcentagemGeral.toFixed(0)}% do limite
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            <div>
              <p className="text-[11px] text-zinc-400 mb-0.5">Meta Estipulada</p>
              <p className="text-base sm:text-xl font-mono tabular-nums font-semibold text-zinc-100">
                R$ {totalEstipuladoGeral.toFixed(2)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-zinc-400 mb-0.5">Total Realizado</p>
              <p className="text-base sm:text-xl font-mono tabular-nums font-semibold text-zinc-100">
                R$ {totalGastoGeral.toFixed(2)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-zinc-400 mb-0.5">Saldo Disponível</p>
              <p className={`text-base sm:text-xl font-mono tabular-nums font-semibold ${
                saldoRestanteGeral < 0 ? 'text-zinc-400 underline decoration-zinc-500' : 'text-zinc-100'
              }`}>
                R$ {saldoRestanteGeral.toFixed(2)}
              </p>
            </div>
          </div>

          <div className="w-full bg-zinc-800 rounded-full h-2 overflow-hidden">
            <div
              className="h-2 rounded-full bg-zinc-200 transition-all duration-300"
              style={{ width: `${Math.min(porcentagemGeral, 100)}%` }}
            />
          </div>
        </section>

        {/* Resumo de Gastos por Responsável (Legends, Nandaii, Ambos) */}
        <section className="bg-white p-5 rounded-xl shadow-xs border border-zinc-200 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-md bg-zinc-100 text-zinc-800 flex items-center justify-center shrink-0">
                <Users className="w-3.5 h-3.5 stroke-[1.75]" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-zinc-900">
                  Distribuição por Responsável
                </h2>
                <p className="text-[11px] text-zinc-500">
                  Aporte individual e despesas compartilhadas
                </p>
              </div>
            </div>

            <div className="text-xs text-zinc-500 flex items-center gap-2">
              <span>Total Processado:</span>
              <span className="font-mono tabular-nums font-semibold text-zinc-900 bg-zinc-100 px-2 py-0.5 rounded border border-zinc-200">
                R$ {totalGastoGeral.toFixed(2)}
              </span>
            </div>
          </div>

          {/* Cards dos 3 Responsáveis */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Legends */}
            <div
              onClick={() => setFiltroAutor(filtroAutor === 'Legends' ? 'Todos' : 'Legends')}
              className={`p-4 rounded-lg border transition cursor-pointer flex flex-col justify-between ${
                filtroAutor === 'Legends'
                  ? 'bg-zinc-900 text-white border-zinc-900 shadow-sm'
                  : 'bg-zinc-50/70 border-zinc-200 hover:border-zinc-300 hover:bg-white text-zinc-900'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className={`w-6 h-6 rounded flex items-center justify-center text-xs ${
                      filtroAutor === 'Legends' ? 'bg-zinc-800 text-zinc-200' : 'bg-zinc-200 text-zinc-700'
                    }`}>
                      <User className="w-3.5 h-3.5" />
                    </div>
                    <span className="font-semibold text-xs tracking-tight">Legends</span>
                  </div>
                  <span className={`text-[11px] font-mono tabular-nums px-1.5 py-0.5 rounded ${
                    filtroAutor === 'Legends' ? 'bg-zinc-800 text-zinc-300' : 'bg-zinc-200/80 text-zinc-700'
                  }`}>
                    {pctLegends.toFixed(0)}%
                  </span>
                </div>

                <div className="my-1.5">
                  <p className="text-xl font-mono tabular-nums font-semibold tracking-tight">
                    R$ {totalLegends.toFixed(2)}
                  </p>
                </div>
              </div>

              <div className={`flex items-center justify-between text-[11px] pt-2 border-t ${
                filtroAutor === 'Legends' ? 'border-zinc-800 text-zinc-400' : 'border-zinc-200 text-zinc-500'
              }`}>
                <span>{qtdLegends} {qtdLegends === 1 ? 'registro' : 'registros'}</span>
                <span className="font-medium">
                  {filtroAutor === 'Legends' ? 'Ativo ✓' : 'Filtrar'}
                </span>
              </div>
            </div>

            {/* Nandaii */}
            <div
              onClick={() => setFiltroAutor(filtroAutor === 'Nandaii' ? 'Todos' : 'Nandaii')}
              className={`p-4 rounded-lg border transition cursor-pointer flex flex-col justify-between ${
                filtroAutor === 'Nandaii'
                  ? 'bg-zinc-900 text-white border-zinc-900 shadow-sm'
                  : 'bg-zinc-50/70 border-zinc-200 hover:border-zinc-300 hover:bg-white text-zinc-900'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className={`w-6 h-6 rounded flex items-center justify-center text-xs ${
                      filtroAutor === 'Nandaii' ? 'bg-zinc-800 text-zinc-200' : 'bg-zinc-200 text-zinc-700'
                    }`}>
                      <User className="w-3.5 h-3.5" />
                    </div>
                    <span className="font-semibold text-xs tracking-tight">Nandaii</span>
                  </div>
                  <span className={`text-[11px] font-mono tabular-nums px-1.5 py-0.5 rounded ${
                    filtroAutor === 'Nandaii' ? 'bg-zinc-800 text-zinc-300' : 'bg-zinc-200/80 text-zinc-700'
                  }`}>
                    {pctNandaii.toFixed(0)}%
                  </span>
                </div>

                <div className="my-1.5">
                  <p className="text-xl font-mono tabular-nums font-semibold tracking-tight">
                    R$ {totalNandaii.toFixed(2)}
                  </p>
                </div>
              </div>

              <div className={`flex items-center justify-between text-[11px] pt-2 border-t ${
                filtroAutor === 'Nandaii' ? 'border-zinc-800 text-zinc-400' : 'border-zinc-200 text-zinc-500'
              }`}>
                <span>{qtdNandaii} {qtdNandaii === 1 ? 'registro' : 'registros'}</span>
                <span className="font-medium">
                  {filtroAutor === 'Nandaii' ? 'Ativo ✓' : 'Filtrar'}
                </span>
              </div>
            </div>

            {/* Ambos */}
            <div
              onClick={() => setFiltroAutor(filtroAutor === 'Ambos' ? 'Todos' : 'Ambos')}
              className={`p-4 rounded-lg border transition cursor-pointer flex flex-col justify-between ${
                filtroAutor === 'Ambos'
                  ? 'bg-zinc-900 text-white border-zinc-900 shadow-sm'
                  : 'bg-zinc-50/70 border-zinc-200 hover:border-zinc-300 hover:bg-white text-zinc-900'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className={`w-6 h-6 rounded flex items-center justify-center text-xs ${
                      filtroAutor === 'Ambos' ? 'bg-zinc-800 text-zinc-200' : 'bg-zinc-200 text-zinc-700'
                    }`}>
                      <Users className="w-3.5 h-3.5" />
                    </div>
                    <span className="font-semibold text-xs tracking-tight">Ambos</span>
                  </div>
                  <span className={`text-[11px] font-mono tabular-nums px-1.5 py-0.5 rounded ${
                    filtroAutor === 'Ambos' ? 'bg-zinc-800 text-zinc-300' : 'bg-zinc-200/80 text-zinc-700'
                  }`}>
                    {pctAmbos.toFixed(0)}%
                  </span>
                </div>

                <div className="my-1.5">
                  <p className="text-xl font-mono tabular-nums font-semibold tracking-tight">
                    R$ {totalAmbos.toFixed(2)}
                  </p>
                </div>
              </div>

              <div className={`flex items-center justify-between text-[11px] pt-2 border-t ${
                filtroAutor === 'Ambos' ? 'border-zinc-800 text-zinc-400' : 'border-zinc-200 text-zinc-500'
              }`}>
                <span>{qtdAmbos} {qtdAmbos === 1 ? 'registro' : 'registros'}</span>
                <span className="font-medium">
                  {filtroAutor === 'Ambos' ? 'Ativo ✓' : 'Filtrar'}
                </span>
              </div>
            </div>
          </div>

          {/* Barra de Divisão Monocromática */}
          {totalGastoGeral > 0 && (
            <div className="pt-2">
              <div className="flex flex-wrap justify-between items-center text-[11px] text-zinc-500 mb-1.5 gap-2">
                <span>Composição proporcional do orçamento executado:</span>
                <div className="flex items-center gap-4 text-zinc-700 font-mono text-[11px]">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-zinc-950 inline-block" />
                    Legends: {pctLegends.toFixed(0)}%
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-zinc-600 inline-block" />
                    Nandaii: {pctNandaii.toFixed(0)}%
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-zinc-400 inline-block" />
                    Ambos: {pctAmbos.toFixed(0)}%
                  </span>
                </div>
              </div>

              <div className="w-full bg-zinc-100 rounded-full h-2 overflow-hidden flex border border-zinc-200/60">
                {pctLegends > 0 && (
                  <div
                    className="bg-zinc-950 h-full transition-all duration-300"
                    style={{ width: `${pctLegends}%` }}
                    title={`Legends: R$ ${totalLegends.toFixed(2)} (${pctLegends.toFixed(0)}%)`}
                  />
                )}
                {pctNandaii > 0 && (
                  <div
                    className="bg-zinc-600 h-full transition-all duration-300"
                    style={{ width: `${pctNandaii}%` }}
                    title={`Nandaii: R$ ${totalNandaii.toFixed(2)} (${pctNandaii.toFixed(0)}%)`}
                  />
                )}
                {pctAmbos > 0 && (
                  <div
                    className="bg-zinc-400 h-full transition-all duration-300"
                    style={{ width: `${pctAmbos}%` }}
                    title={`Ambos: R$ ${totalAmbos.toFixed(2)} (${pctAmbos.toFixed(0)}%)`}
                  />
                )}
              </div>
            </div>
          )}
        </section>

        {/* Gráfico de Barras: Comparativo de Gastos por Categoria (Recharts Monocromático) */}
        <section className="bg-white p-5 rounded-xl shadow-xs border border-zinc-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-md bg-zinc-100 text-zinc-900 flex items-center justify-center shrink-0">
                <BarChart3 className="w-3.5 h-3.5 stroke-[1.75]" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-zinc-900">
                  Comparativo Setorial de Despesas
                </h2>
                <p className="text-[11px] text-zinc-500">
                  Relação entre limite orçado e execução real por categoria
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {maiorGasto && maiorGasto.gasto > 0 && (
                <span className="hidden sm:inline-flex text-[11px] font-mono px-2.5 py-1 rounded-md bg-zinc-100 text-zinc-700 border border-zinc-200">
                  Maior volume: <strong className="ml-1 text-zinc-900">{maiorGasto.categoria}</strong> (R$ {maiorGasto.gasto.toFixed(2)})
                </span>
              )}
              {/* Seletor de modo do gráfico */}
              <div className="inline-flex bg-zinc-100 p-0.5 rounded-lg border border-zinc-200 text-xs">
                <button
                  type="button"
                  onClick={() => setModoGrafico('comparativo')}
                  className={`px-2.5 py-1 rounded-md font-medium transition cursor-pointer text-xs ${
                    modoGrafico === 'comparativo'
                      ? 'bg-white text-zinc-900 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  Gasto vs Meta
                </button>
                <button
                  type="button"
                  onClick={() => setModoGrafico('apenas_gastos')}
                  className={`px-2.5 py-1 rounded-md font-medium transition cursor-pointer text-xs ${
                    modoGrafico === 'apenas_gastos'
                      ? 'bg-white text-zinc-900 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  Apenas Gastos
                </button>
              </div>
            </div>
          </div>

          {/* Gráfico Recharts */}
          <div className="h-64 sm:h-72 w-full pt-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={dadosGrafico}
                margin={{ top: 12, right: 10, left: -16, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F4F4F5" />
                <XAxis
                  dataKey="categoria"
                  tick={{ fontSize: 11, fill: '#71717A' }}
                  tickLine={false}
                  axisLine={{ stroke: '#E4E4E7' }}
                  interval={0}
                  height={32}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: '#71717A' }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) => `R$${val}`}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend
                  wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }}
                  iconType="circle"
                  iconSize={7}
                />
                {modoGrafico === 'comparativo' ? (
                  <>
                    <Bar
                      dataKey="gasto"
                      name="Gasto Realizado (R$)"
                      fill="#18181B"
                      radius={[3, 3, 0, 0]}
                      maxBarSize={28}
                    />
                    <Bar
                      dataKey="meta"
                      name="Meta Aprovada (R$)"
                      fill="#E4E4E7"
                      radius={[3, 3, 0, 0]}
                      maxBarSize={28}
                    />
                  </>
                ) : (
                  <Bar
                    dataKey="gasto"
                    name="Gasto Realizado (R$)"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={38}
                  >
                    {dadosGrafico.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.statusCor} />
                    ))}
                  </Bar>
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Modal / Painel de Metas */}
        {modalMetasAberto && (
          <div 
            id="modal-metas" 
            className="bg-white p-5 rounded-xl border border-zinc-300 shadow-md space-y-4 animate-in fade-in duration-150"
          >
            <div className="flex justify-between items-center border-b border-zinc-100 pb-2.5">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-zinc-700" />
                <h3 className="font-semibold text-sm text-zinc-900">
                  Definir Teto Orçamentário por Categoria (R$)
                </h3>
              </div>
              <button 
                onClick={alternarMetas}
                className="text-zinc-400 hover:text-zinc-700 p-1"
                title="Fechar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs" id="inputs-metas">
              {Object.keys(metas).map((cat) => {
                const IconComponent = CATEGORIA_ICONS[cat] || FileText;
                return (
                  <div key={cat} className="bg-zinc-50 p-2.5 rounded-lg border border-zinc-200">
                    <label className="block font-medium text-zinc-700 mb-1 flex items-center gap-1.5">
                      <IconComponent className="w-3.5 h-3.5 text-zinc-500" />
                      <span>{cat}</span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400 text-xs font-mono">R$</span>
                      <input
                        type="number"
                        id={`meta-${cat}`}
                        value={tempMetas[cat] ?? 0}
                        step="10"
                        min="0"
                        onChange={(e) => {
                          const val = parseFloat(e.target.value);
                          setTempMetas((prev) => ({
                            ...prev,
                            [cat]: isNaN(val) ? 0 : val
                          }));
                        }}
                        className="w-full pl-8 pr-2 py-1.5 border border-zinc-300 rounded-md focus:ring-1 focus:ring-zinc-900 focus:outline-none bg-white font-mono text-xs"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-zinc-100">
              <button
                type="button"
                onClick={alternarMetas}
                className="text-xs px-3.5 py-1.5 rounded-lg font-medium text-zinc-600 hover:bg-zinc-100 transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={guardarMetas}
                disabled={salvandoMetas}
                className="bg-zinc-900 text-white text-xs px-4 py-1.5 rounded-lg font-medium hover:bg-zinc-800 transition cursor-pointer shadow-xs disabled:opacity-50"
              >
                {salvandoMetas ? 'Salvando...' : 'Salvar Metas'}
              </button>
            </div>
          </div>
        )}

        {/* Grade de Categorias */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Execução por Categoria
            </h2>
            <span className="text-[11px] text-zinc-400 font-mono">
              {Object.keys(metas).length} categorias ativas
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5" id="cards-categorias">
            {Object.keys(metas).map((cat) => {
              const estipulado = metas[cat] || 0;
              const gasto = totalPorCategoria[cat] || 0;
              const restante = estipulado - gasto;
              const porcentagem = estipulado > 0 ? (gasto / estipulado) * 100 : 0;
              const IconComponent = CATEGORIA_ICONS[cat] || FileText;

              return (
                <div
                  key={cat}
                  className="bg-white p-4 rounded-xl border border-zinc-200 shadow-xs flex flex-col justify-between hover:border-zinc-300 transition"
                >
                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="font-semibold text-zinc-900 text-sm flex items-center gap-1.5">
                        <IconComponent className="w-3.5 h-3.5 text-zinc-500" />
                        <span>{cat}</span>
                      </span>
                      <span className="text-xs font-mono tabular-nums text-zinc-600 px-1.5 py-0.5 rounded bg-zinc-100">
                        {porcentagem.toFixed(0)}%
                      </span>
                    </div>

                    <div className="w-full bg-zinc-100 rounded-full h-1.5 mb-3 overflow-hidden">
                      <div
                        className="h-1.5 rounded-full bg-zinc-900 transition-all duration-300"
                        style={{ width: `${Math.min(porcentagem, 100)}%` }}
                      />
                    </div>

                    <div className="flex justify-between items-baseline mb-2">
                      <span className="text-xs text-zinc-500">Saldo Restante:</span>
                      <span className={`text-base font-mono tabular-nums font-semibold ${
                        restante < 0 ? 'text-zinc-900 underline decoration-zinc-400' : 'text-zinc-900'
                      }`}>
                        R$ {restante.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-zinc-100 flex justify-between text-[11px] text-zinc-500 font-mono">
                    <span>
                      Gasto: <strong className="text-zinc-800">R$ {gasto.toFixed(2)}</strong>
                    </span>
                    <span>
                      Meta: <strong className="text-zinc-800">R$ {estipulado.toFixed(2)}</strong>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Formulário de Novo Gasto */}
        <form
          id="form-gasto"
          onSubmit={adicionarDespesa}
          className="bg-white p-5 rounded-xl shadow-xs border border-zinc-200 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-zinc-100 pb-2.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5 text-zinc-800" />
              <span>Novo Lançamento Orçamentário</span>
            </h2>
            <span className="text-[11px] text-zinc-400">Sincronização em tempo real</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-1">
              <label htmlFor="categoria" className="block text-xs font-medium text-zinc-700 mb-1">
                Categoria
              </label>
              <select
                id="categoria"
                value={formCategoria}
                onChange={(e) => setFormCategoria(e.target.value)}
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-zinc-900 focus:border-zinc-900 text-sm bg-white"
              >
                {CATEGORIAS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="desc" className="block text-xs font-medium text-zinc-700 mb-1">
                Descrição do Débito
              </label>
              <input
                type="text"
                id="desc"
                placeholder="Identificação da despesa ou fornecedor..."
                required
                value={formDescricao}
                onChange={(e) => setFormDescricao(e.target.value)}
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-zinc-900 focus:border-zinc-900 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="valor" className="block text-xs font-medium text-zinc-700 mb-1">
                Valor (R$)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 text-xs font-mono font-medium">
                  R$
                </span>
                <input
                  type="number"
                  step="0.01"
                  id="valor"
                  placeholder="0,00"
                  required
                  value={formValor}
                  onChange={(e) => setFormValor(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-zinc-900 focus:border-zinc-900 text-sm font-mono"
                />
              </div>
            </div>

            <div>
              <label htmlFor="autor" className="block text-xs font-medium text-zinc-700 mb-1">
                Responsável pelo Lançamento
              </label>
              <select
                id="autor"
                value={formAutor}
                onChange={(e) => setFormAutor(e.target.value)}
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-zinc-900 focus:border-zinc-900 text-sm bg-white"
              >
                {AUTORES.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={submetendoGasto}
            className="w-full bg-zinc-900 hover:bg-zinc-800 active:scale-[0.99] text-white font-medium py-2.5 rounded-lg transition text-xs tracking-wide cursor-pointer shadow-xs flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{submetendoGasto ? 'Registrando...' : 'Registrar Lançamento'}</span>
          </button>
        </form>

        {/* Histórico / Livro-Razão */}
        <section className="bg-white p-5 rounded-xl shadow-xs border border-zinc-200">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4 border-b border-zinc-100 pb-3">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Histórico de Lançamentos
              </h2>
              <p className="text-[11px] text-zinc-400 font-mono">
                {gastosFiltrados.length} {gastosFiltrados.length === 1 ? 'registro' : 'registros'} listados
              </p>
            </div>

            {/* Filtros em linha */}
            <div className="flex flex-wrap items-center gap-2 text-xs w-full sm:w-auto">
              <div className="relative flex-1 sm:w-48">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  placeholder="Buscar lançamento..."
                  value={termoBusca}
                  onChange={(e) => setTermoBusca(e.target.value)}
                  className="w-full pl-8 pr-2.5 py-1.5 border border-zinc-300 rounded-md text-xs focus:ring-1 focus:ring-zinc-900 focus:outline-none bg-zinc-50 focus:bg-white"
                />
              </div>

              <select
                value={filtroAutor}
                onChange={(e) => setFiltroAutor(e.target.value)}
                className="px-2.5 py-1.5 border border-zinc-300 rounded-md text-xs bg-zinc-50 focus:outline-none"
              >
                <option value="Todos">Todos os autores</option>
                {AUTORES.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>

              <select
                value={filtroCategoria}
                onChange={(e) => setFiltroCategoria(e.target.value)}
                className="px-2.5 py-1.5 border border-zinc-300 rounded-md text-xs bg-zinc-50 focus:outline-none"
              >
                <option value="Todas">Todas categorias</option>
                {CATEGORIAS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <ul id="lista-gastos" className="divide-y divide-zinc-100 text-sm">
            {carregandoGastos ? (
              <li className="py-8 text-zinc-400 text-center flex flex-col items-center justify-center gap-2">
                <div className="w-4 h-4 border-2 border-zinc-900 border-t-transparent rounded-full animate-spin" />
                <span className="text-xs">Sincronizando registros...</span>
              </li>
            ) : gastosFiltrados.length === 0 ? (
              <li className="py-8 text-zinc-400 text-center text-xs">
                {gastos.length === 0
                  ? 'Nenhum lançamento registrado no período.'
                  : 'Nenhum lançamento corresponde aos filtros ativos.'}
              </li>
            ) : (
              gastosFiltrados.map((item) => {
                const IconComponent = CATEGORIA_ICONS[item.categoria] || FileText;
                return (
                  <li
                    key={item.id}
                    className="py-3 flex justify-between items-center gap-3 hover:bg-zinc-50/80 px-2 rounded-lg transition"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="font-medium text-zinc-900 truncate text-sm">
                        {item.descricao}
                      </div>
                      <div className="text-xs text-zinc-500 flex flex-wrap items-center gap-1.5 mt-0.5 font-mono">
                        <span className="inline-flex items-center gap-1 text-zinc-700">
                          <IconComponent className="w-3 h-3 text-zinc-400" />
                          <span>{item.categoria}</span>
                        </span>
                        <span className="text-zinc-300">·</span>
                        <span>
                          Pago por <strong className="text-zinc-700 font-sans">{item.autor}</strong>
                        </span>
                        {item.data && (
                          <>
                            <span className="text-zinc-300">·</span>
                            <span className="text-[11px] text-zinc-400">
                              {formatarData(item.data)}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono tabular-nums font-semibold text-zinc-900 text-sm">
                        R$ {Number(item.valor).toFixed(2)}
                      </span>
                      <button
                        type="button"
                        onClick={() => removerGasto(item.id)}
                        disabled={deletandoId === item.id}
                        className="text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 p-1.5 rounded transition cursor-pointer disabled:opacity-30"
                        title="Remover lançamento"
                      >
                        {deletandoId === item.id ? (
                          <div className="w-3.5 h-3.5 border-2 border-zinc-900 border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5 stroke-[1.75]" />
                        )}
                      </button>
                    </div>
                  </li>
                );
              })
            )}
          </ul>
        </section>

      </div>
    </div>
  );
}
