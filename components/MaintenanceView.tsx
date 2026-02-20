import React, { useState, useEffect } from 'react';
import { Report, Vehicle, Driver, Part, UrgencyLevel, Mechanic, QuoteData, Supplier, QuoteItem, PriceEntry, User, UserRole } from '../types';
import { analyzeVehicleIssue } from '../services/geminiService';
import { 
  Wrench, CheckCircle, Clock, AlertTriangle, Play, Check, X, Clipboard, Activity, Truck, Calendar, Zap, 
  LayoutDashboard, PlusCircle, Archive, ShoppingCart, Users, User as UserIcon, Settings, Search, Trash2, DollarSign, Loader2, Save, BarChart3, Briefcase, Timer, Store, Tag, Calculator, StickyNote, Star, ChevronRight, Filter, ArrowLeft, MousePointerClick
} from 'lucide-react';

interface MaintenanceViewProps {
  user?: User; // Logged in user
  reports: Report[];
  onUpdateReport: (report: Report) => void;
  onAddReport: (report: Report) => void;
  onRegisterDriver: (driver: Driver) => void;
  onRegisterVehicle: (vehicle: Vehicle) => void;
  onRegisterMechanic: (mechanic: Mechanic) => void;
  onRegisterUser: (user: User) => void;
  vehicles: Vehicle[];
  drivers: Driver[];
  mechanics: Mechanic[];
}

type Tab = 'KANBAN' | 'PURCHASING' | 'NEW_OS' | 'STATS' | 'HISTORY' | 'REGISTRIES';
type KanbanStatus = 'ABERTO' | 'ORCAMENTO' | 'EM_MANUTENCAO' | 'CONCLUIDO';
type RegistryType = 'DRIVER' | 'VEHICLE' | 'MECHANIC';

const MaintenanceView: React.FC<MaintenanceViewProps> = ({ 
  user, reports, onUpdateReport, onAddReport, onRegisterDriver, onRegisterVehicle, onRegisterMechanic, onRegisterUser, vehicles, drivers, mechanics
}) => {
  const [activeTab, setActiveTab] = useState<Tab>('KANBAN');
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);

  // -- LOGGED IN MECHANIC IDENTITY --
  const [currentMechanic, setCurrentMechanic] = useState<Mechanic | undefined>(undefined);

  useEffect(() => {
    if (user && user.role === 'MAINTENANCE') {
        // Try to match user name with mechanic name
        const found = mechanics.find(m => m.name === user.name);
        setCurrentMechanic(found);
    }
  }, [user, mechanics]);

  // -- STATES FOR NEW OS --
  const [newOSDriverId, setNewOSDriverId] = useState('');
  const [newOSVehicleId, setNewOSVehicleId] = useState('');
  const [newOSDescription, setNewOSDescription] = useState('');
  const [newOSUrgency, setNewOSUrgency] = useState<UrgencyLevel>('MÉDIA');
  const [isSubmittingOS, setIsSubmittingOS] = useState(false);

  // -- STATES FOR ADVANCED QUOTE (PROCUREMENT) --
  const [quoteData, setQuoteData] = useState<QuoteData>({
    items: [],
    suppliers: [],
    prices: [],
    buyerNotes: '',
    freightCost: 0
  });
  const [newItemName, setNewItemName] = useState('');
  const [newItemQty, setNewItemQty] = useState(1);
  const [newSupplierName, setNewSupplierName] = useState('');
  const [laborCost, setLaborCost] = useState(0);

  // -- STATES FOR REGISTRIES --
  const [regType, setRegType] = useState<RegistryType>('DRIVER');
  const [regName, setRegName] = useState('');
  const [regDoc, setRegDoc] = useState('');
  
  // Credentials for New User
  const [regUsername, setRegUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');

  // Sync Quote Data when selecting a report
  const loadReportDataIntoQuote = (reportId: string) => {
    const report = reports.find(r => r.id === reportId);
    if (report) {
        setLaborCost(report.laborCost || 0);
        if (report.quoteData) {
            setQuoteData(report.quoteData);
        } else {
            setQuoteData({
                items: [],
                suppliers: [], 
                prices: [],
                buyerNotes: '',
                freightCost: 0
            });
        }
    }
  };

  useEffect(() => {
    if (selectedReportId) {
        loadReportDataIntoQuote(selectedReportId);
    }
  }, [selectedReportId, reports]);

  // HELPERS
  const handleCreateOS = async (e: React.FormEvent) => {
    e.preventDefault();
    if(!newOSDescription) return;
    setIsSubmittingOS(true);
    const analysis = await analyzeVehicleIssue(newOSDescription);
    const driver = drivers.find(d => d.id === newOSDriverId);
    const vehicle = vehicles.find(v => v.id === newOSVehicleId);
    
    const newReport: Report = {
      id: crypto.randomUUID(),
      driverName: driver?.name || 'Oficina Interna',
      driverId: driver?.id || 'maint_user',
      vehicleId: vehicle?.id || '',
      vehicleInfo: vehicle ? `${vehicle.model} (${vehicle.plate})` : 'Veículo da Oficina',
      description: newOSDescription,
      userUrgency: newOSUrgency,
      timestamp: Date.now(),
      status: 'ABERTO',
      aiAnalysis: analysis
    };
    onAddReport(newReport);
    setIsSubmittingOS(false);
    setNewOSDescription('');
    setActiveTab('KANBAN');
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    if (!regName || !regDoc) return;
    if (regType !== 'VEHICLE' && (!regUsername || !regPassword)) {
        alert("Para funcionários, Login e Senha são obrigatórios.");
        return;
    }

    if (regType === 'DRIVER') {
      onRegisterDriver({ id: crypto.randomUUID(), name: regName, licenseNumber: regDoc, phone: '' });
      onRegisterUser({
          id: crypto.randomUUID(),
          username: regUsername,
          password: regPassword,
          name: regName,
          role: UserRole.DRIVER
      });
      alert(`Motorista e Usuário ${regUsername} criados.`);
    } else if (regType === 'VEHICLE') {
      onRegisterVehicle({ id: crypto.randomUUID(), model: regName, plate: regDoc, type: 'Carro' });
      alert(`Veículo ${regDoc} cadastrado.`);
    } else {
      onRegisterMechanic({ id: crypto.randomUUID(), name: regName, specialty: regDoc });
      onRegisterUser({
          id: crypto.randomUUID(),
          username: regUsername,
          password: regPassword,
          name: regName,
          role: UserRole.MAINTENANCE
      });
      alert(`Mecânico e Usuário ${regUsername} criados.`);
    }
    setRegName(''); setRegDoc(''); 
    setRegUsername(''); setRegPassword('');
  };

  const assignMechanic = (mechanicId: string) => {
    if (!selectedReportId) return;
    const report = reports.find(r => r.id === selectedReportId);
    if (!report) return;
    onUpdateReport({ ...report, assignedMechanicId: mechanicId });
  };

  const takeOwnership = (e: React.MouseEvent, report: Report) => {
     e.stopPropagation();
     if(currentMechanic) {
         onUpdateReport({ ...report, assignedMechanicId: currentMechanic.id });
     }
  }

  const moveStatus = (report: Report, status: Report['status']) => {
    const updates: Partial<Report> = { status };
    if (status === 'CONCLUIDO') {
        updates.completedAt = Date.now();
    }
    onUpdateReport({ ...report, ...updates });
  };

  // --- PROCUREMENT LOGIC (Same as before) ---
  const addQuoteItem = () => {
    if (!newItemName) return;
    const newItem: QuoteItem = { id: crypto.randomUUID(), name: newItemName, quantity: newItemQty };
    setQuoteData(prev => ({ ...prev, items: [...prev.items, newItem] }));
    setNewItemName(''); setNewItemQty(1);
  };

  const addSupplier = () => {
    if (!newSupplierName) return;
    const newSupp: Supplier = { id: crypto.randomUUID(), name: newSupplierName, rating: 5 };
    setQuoteData(prev => ({ ...prev, suppliers: [...prev.suppliers, newSupp] }));
    setNewSupplierName('');
  };

  const updatePrice = (itemId: string, supplierId: string, price: number) => {
    setQuoteData(prev => {
        const existingIndex = prev.prices.findIndex(p => p.itemId === itemId && p.supplierId === supplierId);
        const newPrices = [...prev.prices];
        if (existingIndex >= 0) {
            newPrices[existingIndex] = { ...newPrices[existingIndex], price };
        } else {
            newPrices.push({ itemId, supplierId, price, selected: false });
        }
        return { ...prev, prices: newPrices };
    });
  };

  const selectBestPrice = (itemId: string, supplierId: string) => {
    setQuoteData(prev => {
        const newPrices = prev.prices.map(p => {
            if (p.itemId === itemId) {
                return { ...p, selected: p.supplierId === supplierId };
            }
            return p;
        });
        if (!newPrices.find(p => p.itemId === itemId && p.supplierId === supplierId)) {
            newPrices.push({ itemId, supplierId, price: 0, selected: true });
        }
        return { ...prev, prices: newPrices };
    });
  };

  const calculateTotal = () => {
    let partsTotal = 0;
    quoteData.items.forEach(item => {
        const selectedPrice = quoteData.prices.find(p => p.itemId === item.id && p.selected);
        if (selectedPrice) {
            partsTotal += selectedPrice.price * item.quantity;
        }
    });
    return partsTotal + laborCost + (quoteData.freightCost || 0);
  };

  const saveQuoteToReport = (approve: boolean = false) => {
    if (!selectedReportId) return;
    const report = reports.find(r => r.id === selectedReportId);
    if (!report) return;

    const finalParts: Part[] = quoteData.items.map(item => {
        const selectedPrice = quoteData.prices.find(p => p.itemId === item.id && p.selected);
        return {
            id: item.id,
            name: item.name,
            quantity: item.quantity,
            unitPrice: selectedPrice ? selectedPrice.price : 0
        };
    }).filter(p => p.unitPrice > 0);

    const newStatus = approve ? 'EM_MANUTENCAO' : (report.status === 'ABERTO' ? 'ORCAMENTO' : report.status);

    onUpdateReport({
        ...report,
        quoteData: quoteData,
        parts: finalParts,
        laborCost: laborCost,
        totalCost: calculateTotal(),
        status: newStatus
    });

    if(approve) {
        alert("Compra aprovada! A OS foi movida para Execução.");
        if(activeTab === 'PURCHASING') setSelectedReportId(null);
    } else {
        alert("Cotação salva com sucesso!");
    }
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'ABERTO': return 'border-l-red-500';
      case 'ORCAMENTO': return 'border-l-yellow-500';
      case 'EM_MANUTENCAO': return 'border-l-brand-primary'; 
      case 'CONCLUIDO': return 'border-l-green-500';
      default: return 'border-l-gray-500';
    }
  };

  // --- RENDERERS ---

  // ... (RenderStats remains similar, omitted for brevity if no changes)
   const renderStats = () => {
     const closedReports = reports.filter(r => r.status === 'CONCLUIDO');
     return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 animate-fade-in pb-20 md:pb-10">
            <div className="glass-panel p-6 rounded-2xl flex flex-col justify-between relative overflow-hidden group">
                <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:scale-110 transition-transform"><CheckCircle className="w-24 h-24 text-green-500" /></div>
                <h3 className="text-gray-400 font-bold uppercase text-xs tracking-widest">OS Concluídas</h3>
                <p className="text-4xl font-black text-white mt-2">{closedReports.length}</p>
            </div>
             <div className="glass-panel p-6 rounded-2xl flex flex-col justify-between relative overflow-hidden group">
                <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:scale-110 transition-transform"><AlertTriangle className="w-24 h-24 text-red-500" /></div>
                <h3 className="text-gray-400 font-bold uppercase text-xs tracking-widest">OS em Aberto</h3>
                <p className="text-4xl font-black text-white mt-2">{reports.filter(r => r.status === 'ABERTO').length}</p>
            </div>
             <div className="glass-panel p-6 rounded-2xl flex flex-col justify-between relative overflow-hidden group">
                <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:scale-110 transition-transform"><DollarSign className="w-24 h-24 text-yellow-500" /></div>
                <h3 className="text-gray-400 font-bold uppercase text-xs tracking-widest">Aguardando Cotação</h3>
                <p className="text-4xl font-black text-white mt-2">{reports.filter(r => r.status === 'ORCAMENTO').length}</p>
            </div>
            <div className="glass-panel p-6 rounded-2xl flex flex-col justify-between relative overflow-hidden group">
                <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:scale-110 transition-transform"><Briefcase className="w-24 h-24 text-brand-secondary" /></div>
                <h3 className="text-gray-400 font-bold uppercase text-xs tracking-widest">Mecânicos</h3>
                <p className="text-4xl font-black text-white mt-2">{mechanics.length}</p>
            </div>
        </div>
    );
  };

  const renderPurchasingModule = () => {
    // ... (Same content as previous response, keeping it intact)
    // Filter reports that need quotes (ORCAMENTO) or are just OPEN
    const quoteQueue = reports.filter(r => r.status === 'ORCAMENTO' || (r.status === 'ABERTO' && r.quoteData));

    // Determine visibility logic for mobile
    // If on mobile and a report is selected, hide the list and show details
    const showList = !selectedReportId;
    const showDetail = !!selectedReportId;

    return (
        <div className="flex flex-col lg:flex-row h-full gap-0 lg:gap-6 animate-fade-in relative">
            {/* LEFT COLUMN: Queue of Requests */}
            {/* Mobile: Hide if detail is selected. Desktop: Always show */}
            <div className={`w-full lg:w-80 glass-panel lg:rounded-2xl flex flex-col overflow-hidden transition-all absolute inset-0 lg:relative z-10 lg:z-auto ${selectedReportId ? 'hidden lg:flex' : 'flex'}`}>
                <div className="p-4 bg-black/20 border-b border-white/5">
                    <h3 className="text-white font-bold flex items-center gap-2">
                        <ShoppingCart className="h-5 w-5 text-yellow-500" /> Solicitações ({quoteQueue.length})
                    </h3>
                    <div className="mt-2 relative">
                        <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-500" />
                        <input placeholder="Filtrar por placa..." className="w-full bg-black/30 border border-white/10 rounded-lg py-2 pl-9 pr-3 text-xs text-white outline-none" />
                    </div>
                </div>
                <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-2 pb-24 lg:pb-2">
                    {quoteQueue.length === 0 ? (
                        <div className="text-center p-8 text-gray-500 text-sm">Nenhuma solicitação pendente.</div>
                    ) : (
                        quoteQueue.map(report => (
                            <div 
                                key={report.id}
                                onClick={() => setSelectedReportId(report.id)}
                                className={`p-4 rounded-xl cursor-pointer transition-all border active:scale-95 ${
                                    selectedReportId === report.id 
                                    ? 'bg-brand-primary/10 border-brand-primary/50 shadow-lg' 
                                    : 'bg-white/5 border-transparent hover:bg-white/10'
                                }`}
                            >
                                <div className="flex justify-between items-start mb-1">
                                    <span className="font-bold text-white text-sm">{report.vehicleInfo.split('(')[0]}</span>
                                    <span className="text-[10px] bg-yellow-500/20 text-yellow-500 px-1.5 py-0.5 rounded border border-yellow-500/30">Cotação</span>
                                </div>
                                <p className="text-xs text-gray-400 line-clamp-2 mb-2">{report.description}</p>
                                <div className="flex justify-between items-center text-[10px] text-gray-500">
                                    <span>{new Date(report.timestamp).toLocaleDateString()}</span>
                                    {report.quoteData && report.quoteData.items.length > 0 && (
                                        <span className="flex items-center gap-1 text-green-400">
                                            <Tag className="h-3 w-3" /> {report.quoteData.items.length} itens
                                        </span>
                                    )}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* RIGHT COLUMN: The Workspace */}
            <div className={`flex-1 flex flex-col fixed inset-0 z-50 bg-[#020617] lg:bg-transparent lg:static lg:z-auto transition-transform duration-300 ${selectedReportId ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'}`}>
                {selectedReportId ? (
                    <div className="glass-card lg:rounded-2xl h-full flex flex-col border-none lg:border lg:border-white/5 overflow-hidden">
                         {/* Toolbar */}
                         <div className="p-4 bg-gradient-to-r from-gray-900 to-gray-800 border-b border-white/5 flex flex-col gap-3 lg:flex-row lg:justify-between lg:items-center sticky top-0 z-20">
                            <div className="flex items-center gap-3">
                                <button 
                                    onClick={() => setSelectedReportId(null)}
                                    className="lg:hidden p-2 -ml-2 text-white hover:bg-white/10 rounded-full"
                                >
                                    <ArrowLeft className="h-6 w-6" />
                                </button>
                                <div>
                                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                                        {reports.find(r => r.id === selectedReportId)?.vehicleInfo}
                                    </h2>
                                    <p className="text-xs text-gray-400 font-mono">ID: {selectedReportId.substring(0,8).toUpperCase()}</p>
                                </div>
                            </div>
                            <div className="flex items-center justify-between lg:justify-end gap-3 w-full lg:w-auto">
                                <div className="bg-black/40 px-3 py-1.5 rounded-lg border border-white/10 flex-1 lg:flex-none text-center lg:text-left">
                                    <span className="text-xs text-gray-500 uppercase font-bold mr-2 block lg:inline">Total Atual</span>
                                    <span className="text-lg font-mono text-green-400 font-bold">R$ {calculateTotal().toFixed(2)}</span>
                                </div>
                                <button 
                                    onClick={() => saveQuoteToReport(true)}
                                    className="bg-green-600 hover:bg-green-500 text-white text-xs font-bold px-4 py-2.5 rounded-lg flex items-center gap-2 transition-colors shadow-lg"
                                >
                                    <CheckCircle className="h-4 w-4" /> <span className="hidden sm:inline">Aprovar Compra</span><span className="sm:hidden">Aprovar</span>
                                </button>
                            </div>
                        </div>

                        {/* Scrolling Workspace */}
                        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 lg:p-6 pb-24 lg:pb-6">
                            
                            {/* Input Area */}
                            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 lg:gap-6 mb-8">
                                <div className="glass-panel p-4 rounded-xl">
                                    <h4 className="text-xs font-bold text-gray-400 uppercase mb-3 flex items-center gap-2">
                                        <PlusCircle className="h-4 w-4 text-brand-primary" /> Adicionar Peças
                                    </h4>
                                    <div className="flex flex-col sm:flex-row gap-2">
                                        <div className="flex gap-2 flex-1">
                                            <input 
                                                placeholder="Nome da Peça" 
                                                className="flex-1 bg-black/20 border border-white/10 rounded-lg p-2 text-white text-sm focus:border-brand-primary outline-none"
                                                value={newItemName} onChange={e => setNewItemName(e.target.value)}
                                            />
                                            <input 
                                                type="number" placeholder="Qtd" 
                                                className="w-16 bg-black/20 border border-white/10 rounded-lg p-2 text-white text-sm outline-none"
                                                value={newItemQty} onChange={e => setNewItemQty(Number(e.target.value))}
                                            />
                                        </div>
                                        <button onClick={addQuoteItem} className="bg-brand-primary hover:bg-orange-600 text-white p-2 rounded-lg transition-colors flex items-center justify-center">
                                            <PlusCircle className="h-5 w-5 sm:hidden" /><span className="sm:hidden ml-2 font-bold text-sm">Adicionar</span>
                                            <PlusCircle className="h-5 w-5 hidden sm:block" />
                                        </button>
                                    </div>
                                </div>
                                <div className="glass-panel p-4 rounded-xl">
                                    <h4 className="text-xs font-bold text-gray-400 uppercase mb-3 flex items-center gap-2">
                                        <Store className="h-4 w-4 text-blue-500" /> Adicionar Fornecedores
                                    </h4>
                                    <div className="flex gap-2">
                                        <input 
                                            placeholder="Nome do Fornecedor" 
                                            className="flex-1 bg-black/20 border border-white/10 rounded-lg p-2 text-white text-sm focus:border-blue-500 outline-none"
                                            value={newSupplierName} onChange={e => setNewSupplierName(e.target.value)}
                                        />
                                        <button onClick={addSupplier} className="bg-blue-600 hover:bg-blue-500 text-white p-2 rounded-lg transition-colors">
                                            <Store className="h-5 w-5" />
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* THE MATRIX */}
                            <div className="mb-8">
                                <div className="overflow-x-auto rounded-xl border border-white/10 shadow-xl bg-[#0f172a]/50 pb-2">
                                    <table className="w-full text-left text-sm min-w-[600px] lg:min-w-full">
                                        <thead>
                                            <tr className="bg-white/5 text-gray-400 uppercase text-xs">
                                                <th className="p-4 sticky left-0 bg-[#162032] z-10 w-48 lg:w-64 shadow-[2px_0_5px_rgba(0,0,0,0.3)] border-r border-white/10">Item Requisitado</th>
                                                {quoteData.suppliers.map(sup => (
                                                    <th key={sup.id} className="p-4 min-w-[140px] text-center border-l border-white/5 relative group">
                                                        <div className="text-white font-bold truncate max-w-[120px] mx-auto">{sup.name}</div>
                                                        <button className="absolute top-2 right-2 opacity-100 lg:opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-300">
                                                            <X className="h-3 w-3" />
                                                        </button>
                                                    </th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-white/5">
                                            {quoteData.items.map(item => (
                                                <tr key={item.id} className="hover:bg-white/5 group">
                                                    <td className="p-4 sticky left-0 bg-[#0f172a] z-10 group-hover:bg-[#1e293b] transition-colors border-r border-white/10 shadow-[2px_0_5px_rgba(0,0,0,0.3)]">
                                                        <div className="flex justify-between items-start">
                                                            <div className="overflow-hidden">
                                                                <div className="font-bold text-white truncate pr-2">{item.name}</div>
                                                                <div className="text-xs text-gray-500">Qtd: {item.quantity} un.</div>
                                                            </div>
                                                            <button 
                                                                onClick={() => setQuoteData(p => ({...p, items: p.items.filter(i => i.id !== item.id)}))}
                                                                className="opacity-100 lg:opacity-0 group-hover:opacity-100 text-red-500 hover:bg-red-500/10 p-1 rounded"
                                                            >
                                                                <Trash2 className="h-3 w-3" />
                                                            </button>
                                                        </div>
                                                    </td>
                                                    {quoteData.suppliers.map(sup => {
                                                        const priceEntry = quoteData.prices.find(p => p.itemId === item.id && p.supplierId === sup.id);
                                                        const isSelected = priceEntry?.selected;
                                                        
                                                        const itemPrices = quoteData.prices.filter(p => p.itemId === item.id && p.price > 0).map(p => p.price);
                                                        const minPrice = itemPrices.length > 0 ? Math.min(...itemPrices) : 0;
                                                        const isCheapest = priceEntry && priceEntry.price > 0 && priceEntry.price === minPrice;

                                                        return (
                                                            <td key={sup.id} className={`p-2 border-l border-white/5 text-center transition-colors ${isSelected ? 'bg-green-500/5' : ''}`}>
                                                                <div className="flex flex-col gap-2 items-center p-2 rounded-lg hover:bg-white/5">
                                                                    <div className="relative w-full">
                                                                        <span className="absolute left-2 top-2 text-gray-500 text-xs">R$</span>
                                                                        <input 
                                                                            type="number" 
                                                                            className={`w-full bg-black/30 border rounded-lg py-1.5 pl-6 pr-2 text-sm text-center outline-none focus:border-brand-primary ${
                                                                                isSelected ? 'border-green-500 text-green-400 font-bold' : 
                                                                                isCheapest ? 'border-yellow-500/50 text-yellow-100' : 'border-white/10 text-white'
                                                                            }`}
                                                                            value={priceEntry?.price || ''}
                                                                            placeholder="--"
                                                                            onChange={(e) => updatePrice(item.id, sup.id, Number(e.target.value))}
                                                                        />
                                                                        {isCheapest && <div className="absolute -top-2 -right-1 text-[8px] bg-yellow-500 text-black font-bold px-1 rounded">MELHOR</div>}
                                                                    </div>
                                                                    <button 
                                                                        onClick={() => selectBestPrice(item.id, sup.id)}
                                                                        className={`w-full text-[10px] uppercase font-bold py-2 lg:py-1 rounded transition-all touch-manipulation ${isSelected ? 'bg-green-600 text-white shadow-md' : 'bg-white/5 text-gray-500 hover:bg-white/10'}`}
                                                                    >
                                                                        {isSelected ? <Check className="h-3 w-3 mx-auto" /> : 'Selecionar'}
                                                                    </button>
                                                                </div>
                                                            </td>
                                                        );
                                                    })}
                                                </tr>
                                            ))}
                                            {quoteData.items.length === 0 && (
                                                <tr><td colSpan={quoteData.suppliers.length + 1} className="p-12 text-center text-gray-500 italic">Adicione itens e fornecedores acima para começar.</td></tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            {/* Logistics & Notes Row */}
                            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                                <div className="glass-panel p-6 rounded-xl relative">
                                     <h4 className="text-sm font-bold text-gray-400 uppercase mb-4 flex items-center gap-2">
                                        <Clipboard className="h-4 w-4" /> Notas do Comprador
                                    </h4>
                                    <textarea 
                                        className="w-full h-32 bg-yellow-500/5 border border-yellow-500/20 rounded-lg p-3 text-yellow-100/90 text-sm resize-none focus:outline-none focus:bg-yellow-500/10 placeholder-yellow-500/30"
                                        placeholder="Prazos de entrega, condições de pagamento, contatos..."
                                        value={quoteData.buyerNotes}
                                        onChange={(e) => setQuoteData(prev => ({...prev, buyerNotes: e.target.value}))}
                                    />
                                    <StickyNote className="absolute bottom-4 right-4 h-12 w-12 text-yellow-500/10" />
                                </div>

                                <div className="glass-panel p-6 rounded-xl">
                                     <h4 className="text-sm font-bold text-gray-400 uppercase mb-4 flex items-center gap-2">
                                        <Calculator className="h-4 w-4" /> Custos Adicionais
                                    </h4>
                                    <div className="space-y-4">
                                        <div className="flex justify-between items-center bg-black/20 p-3 rounded-lg border border-white/5">
                                            <span className="text-sm text-gray-300">Frete / Entrega</span>
                                            <div className="flex items-center gap-2">
                                                <span className="text-xs text-gray-500">R$</span>
                                                <input 
                                                    type="number" className="w-24 bg-transparent text-right text-white font-mono outline-none border-b border-white/10 focus:border-brand-primary"
                                                    value={quoteData.freightCost} onChange={e => setQuoteData(p => ({...p, freightCost: Number(e.target.value)}))}
                                                />
                                            </div>
                                        </div>
                                         <div className="flex justify-between items-center bg-black/20 p-3 rounded-lg border border-white/5">
                                            <span className="text-sm text-gray-300">Mão de Obra (Estimada)</span>
                                            <div className="flex items-center gap-2">
                                                <span className="text-xs text-gray-500">R$</span>
                                                <input 
                                                    type="number" className="w-24 bg-transparent text-right text-white font-mono outline-none border-b border-white/10 focus:border-brand-primary"
                                                    value={laborCost} onChange={e => setLaborCost(Number(e.target.value))}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                    
                                    <div className="mt-6 flex gap-3">
                                        <button 
                                            onClick={() => saveQuoteToReport(false)}
                                            className="flex-1 bg-white/5 hover:bg-white/10 text-white font-bold py-3 rounded-lg transition-colors flex justify-center items-center gap-2"
                                        >
                                            <Save className="h-4 w-4" /> Salvar Rascunho
                                        </button>
                                    </div>
                                </div>
                            </div>

                        </div>
                    </div>
                ) : (
                    <div className="hidden lg:flex h-full glass-panel rounded-2xl flex-col items-center justify-center text-center p-10 opacity-60">
                        <Store className="h-24 w-24 text-gray-600 mb-6" />
                        <h2 className="text-2xl font-bold text-white mb-2">Central de Compras</h2>
                        <p className="text-gray-400 max-w-md">Selecione uma solicitação na lista à esquerda para iniciar o processo de cotação e compra de peças.</p>
                    </div>
                )}
            </div>
        </div>
    );
  };

  const renderKanban = () => {
    const columns: {id: KanbanStatus, label: string, icon: any, color: string}[] = [
      { id: 'ABERTO', label: 'Em Aberto', icon: AlertTriangle, color: 'text-red-400' },
      { id: 'ORCAMENTO', label: 'Em Cotação', icon: DollarSign, color: 'text-yellow-400' },
      { id: 'EM_MANUTENCAO', label: 'Em Execução', icon: Wrench, color: 'text-brand-primary' }, // Orange
      { id: 'CONCLUIDO', label: 'Finalizado', icon: CheckCircle, color: 'text-green-400' },
    ];

    return (
      <div className="flex flex-col lg:flex-row gap-4 h-full overflow-y-auto lg:overflow-x-auto pb-20 lg:pb-4">
        {columns.map(col => (
          <div key={col.id} className="min-w-full lg:min-w-[280px] w-full flex-1 flex flex-col gap-4">
            <div className={`glass-panel p-3 rounded-xl border-b-2 flex items-center gap-2 ${col.color.replace('text', 'border')}`}>
              <col.icon className={`h-5 w-5 ${col.color}`} />
              <span className="font-bold text-white uppercase text-xs tracking-wider">{col.label}</span>
              <span className="ml-auto bg-white/10 text-xs px-2 py-0.5 rounded-full font-mono">
                {reports.filter(r => r.status === col.id).length}
              </span>
            </div>
            <div className="flex-1 space-y-3">
              {reports.filter(r => r.status === col.id).map(r => {
                const mech = mechanics.find(m => m.id === r.assignedMechanicId);
                const isAssignedToMe = currentMechanic && r.assignedMechanicId === currentMechanic.id;

                return (
                  <div 
                    key={r.id} 
                    onClick={() => {
                        setSelectedReportId(r.id);
                        if(col.id === 'ORCAMENTO') setActiveTab('PURCHASING');
                    }}
                    className={`glass-card p-4 rounded-xl cursor-pointer hover:bg-white/10 transition-all border-l-4 ${getStatusColor(r.status)} active:scale-98 relative group
                        ${isAssignedToMe ? 'bg-brand-primary/10 border-r border-r-brand-primary shadow-[0_0_15px_rgba(249,115,22,0.1)]' : ''}
                    `}
                  >
                    <div className="flex justify-between mb-2">
                      <span className="text-[10px] font-bold bg-black/30 px-2 py-0.5 rounded text-gray-300">{r.vehicleInfo.split('(')[0]}</span>
                      {r.userUrgency === 'IMEDIATA' && <AlertTriangle className="h-4 w-4 text-red-500 animate-pulse" />}
                    </div>
                    <h4 className="text-sm font-bold text-white leading-tight mb-1">{r.aiAnalysis?.technicalTitle || "Análise Pendente"}</h4>
                    <p className="text-xs text-gray-500 line-clamp-2">{r.description}</p>
                    
                    <div className="mt-3 flex items-center justify-between border-t border-white/5 pt-2">
                        {col.id === 'ORCAMENTO' ? (
                            <div className="w-full text-center text-[10px] bg-yellow-500/10 text-yellow-500 py-2 rounded border border-yellow-500/20 font-bold uppercase tracking-wider">
                                Toque para Cotar
                            </div>
                        ) : (
                            <>
                            {mech ? (
                                <div className={`flex items-center gap-1 text-[10px] ${isAssignedToMe ? 'text-brand-primary font-bold' : 'text-gray-400'}`}>
                                    <UserIcon className="h-3 w-3" /> {isAssignedToMe ? 'VOCÊ' : mech.name.split(' ')[0]}
                                </div>
                            ) : (
                                currentMechanic ? (
                                    <button 
                                        onClick={(e) => takeOwnership(e, r)}
                                        className="text-[10px] bg-white/10 hover:bg-white/20 text-white px-2 py-0.5 rounded flex items-center gap-1 transition-colors"
                                    >
                                        <MousePointerClick className="h-3 w-3" /> Assumir
                                    </button>
                                ) : (
                                    <div className="text-[10px] text-gray-600 italic">Sem técnico</div>
                                )
                            )}
                            {r.totalCost && r.totalCost > 0 && (
                                <div className="text-xs font-mono text-green-400">R$ {r.totalCost.toFixed(2)}</div>
                            )}
                            </>
                        )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderSelectedOSModal = () => {
    // If we are in purchasing tab, we don't show the modal, we show the workspace
    if (activeTab === 'PURCHASING') return null;
    
    if (!selectedReportId) return null;
    const report = reports.find(r => r.id === selectedReportId);
    if (!report) return null;
    
    const isAssignedToMe = currentMechanic && report.assignedMechanicId === currentMechanic.id;

    return (
      <div className="fixed inset-0 z-[60] flex items-center justify-center p-0 lg:p-4 bg-black/80 lg:bg-black/60 backdrop-blur-sm animate-fade-in">
        <div className="bg-[#0f172a] w-full max-w-5xl h-full lg:h-[90vh] lg:rounded-3xl border border-white/10 shadow-2xl flex flex-col overflow-hidden relative">
            <div className="p-4 lg:p-6 border-b border-white/10 flex justify-between items-center bg-black/20">
              <div className="flex items-center gap-4">
                 <div className="hidden lg:block p-3 bg-brand-primary/20 rounded-xl text-brand-primary"><Wrench className="h-6 w-6" /></div>
                 <div>
                    <h2 className="text-lg lg:text-2xl font-bold text-white">{report.vehicleInfo}</h2>
                    <p className="text-xs lg:text-sm text-gray-400 font-mono">OS #{report.id.substring(0,8).toUpperCase()}</p>
                 </div>
              </div>
              <button onClick={() => setSelectedReportId(null)} className="p-2 hover:bg-white/10 rounded-full"><X className="h-6 w-6 text-gray-400" /></button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 lg:p-8 grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 custom-scrollbar pb-20 lg:pb-0">
               <div className="space-y-6">
                  <div className="glass-panel p-6 rounded-2xl">
                    <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-4">Relato & IA</h3>
                    <div className="mb-4">
                      <p className="text-white italic text-lg">"{report.description}"</p>
                      <div className="mt-2 text-xs text-gray-500 flex gap-2">
                        <UserIcon className="h-3 w-3" /> {report.driverName}
                      </div>
                    </div>
                    <div className="bg-gradient-to-br from-brand-secondary/20 to-brand-primary/10 border border-brand-primary/30 p-4 rounded-xl">
                       <h4 className="text-brand-primary font-bold flex items-center gap-2 mb-2"><Zap className="h-4 w-4" /> Diagnóstico Sugerido</h4>
                       <p className="text-white font-bold text-lg mb-1">{report.aiAnalysis?.technicalTitle}</p>
                       <p className="text-gray-300 text-sm">{report.aiAnalysis?.recommendedAction}</p>
                    </div>
                  </div>
                  {/* Read Only Quote View in Details */}
                  {report.parts && report.parts.length > 0 && (
                      <div className="glass-panel p-6 rounded-2xl">
                          <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-4">Peças Aprovadas</h3>
                          <div className="space-y-2">
                              {report.parts.map((p, idx) => (
                                  <div key={idx} className="flex justify-between text-sm text-white border-b border-white/5 pb-1">
                                      <span>{p.quantity}x {p.name}</span>
                                      <span className="font-mono text-gray-400">R$ {(p.unitPrice * p.quantity).toFixed(2)}</span>
                                  </div>
                              ))}
                              <div className="flex justify-between pt-2 text-green-400 font-bold">
                                  <span>Total</span>
                                  <span>R$ {report.totalCost?.toFixed(2)}</span>
                              </div>
                          </div>
                      </div>
                  )}
               </div>

               <div className="space-y-6">
                  <div className="glass-panel p-6 rounded-2xl">
                     <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-4">Gerenciamento</h3>
                     <div className="mb-6">
                        <label className="block text-gray-400 text-xs font-bold mb-2">Técnico Responsável</label>
                        {isAssignedToMe ? (
                            <div className="p-3 bg-brand-primary/20 border border-brand-primary/40 rounded-lg flex items-center justify-between text-brand-primary font-bold mb-2">
                                <span className="flex items-center gap-2"><UserIcon className="h-4 w-4" /> Atribuído a Você</span>
                                <CheckCircle className="h-5 w-5" />
                            </div>
                        ) : (
                            <select 
                                value={report.assignedMechanicId || ''}
                                onChange={(e) => assignMechanic(e.target.value)}
                                className="w-full bg-black/30 border border-white/10 rounded-lg p-2 text-white text-sm focus:border-brand-primary outline-none"
                            >
                                <option value="">-- Selecionar Mecânico --</option>
                                {mechanics.map(m => (
                                    <option key={m.id} value={m.id}>{m.name} - {m.specialty}</option>
                                ))}
                            </select>
                        )}
                        {currentMechanic && !isAssignedToMe && (
                             <button 
                                onClick={(e) => takeOwnership(e as any, report)}
                                className="w-full mt-2 text-xs font-bold bg-white/5 hover:bg-brand-primary hover:text-white text-gray-400 py-2 rounded-lg transition-colors border border-white/5"
                             >
                                Assumir esta OS
                             </button>
                        )}
                     </div>

                     <div className="flex flex-col gap-2">
                        {['ABERTO', 'ORCAMENTO', 'EM_MANUTENCAO', 'CONCLUIDO'].map((st) => (
                           <button 
                            key={st}
                            onClick={() => moveStatus(report, st as any)}
                            disabled={report.status === st}
                            className={`w-full py-3 rounded-lg text-xs font-bold uppercase transition-all ${
                              report.status === st 
                              ? 'bg-brand-primary text-white shadow-lg' 
                              : 'bg-white/5 text-gray-500 hover:bg-white/10'
                            }`}
                           >
                              {st.replace('_', ' ')}
                           </button>
                        ))}
                     </div>
                     
                     <div className="mt-6 pt-6 border-t border-white/10 text-center">
                        <button 
                            onClick={() => {
                                setSelectedReportId(report.id);
                                setActiveTab('PURCHASING');
                            }}
                            className="w-full py-3 rounded-lg bg-blue-500/20 text-blue-400 text-xs font-bold hover:bg-blue-500 hover:text-white flex items-center justify-center gap-2 transition-all"
                        >
                            <ShoppingCart className="h-4 w-4" /> Abrir no Módulo de Compras
                        </button>
                     </div>
                  </div>
               </div>
            </div>
        </div>
      </div>
    );
  };

  const renderNewOS = () => (
    <div className="max-w-2xl mx-auto glass-card p-4 lg:p-8 rounded-2xl lg:rounded-3xl animate-fade-in pb-20">
       <h2 className="text-xl lg:text-2xl font-bold text-white mb-6 flex items-center gap-3">
          <Wrench className="h-6 w-6 text-brand-primary" /> Abrir Nova OS (Oficina)
       </h2>
       <form onSubmit={handleCreateOS} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
             <div>
                <label className="block text-gray-400 text-xs font-bold mb-2">Veículo</label>
                <select 
                  value={newOSVehicleId} onChange={e => setNewOSVehicleId(e.target.value)}
                  className="w-full bg-black/30 border border-white/10 rounded-xl p-3 text-white focus:border-brand-primary outline-none"
                >
                   <option value="">Selecione...</option>
                   {vehicles.map(v => <option key={v.id} value={v.id}>{v.plate} - {v.model}</option>)}
                </select>
             </div>
             <div>
                <label className="block text-gray-400 text-xs font-bold mb-2">Motorista Responsável</label>
                 <select 
                  value={newOSDriverId} onChange={e => setNewOSDriverId(e.target.value)}
                  className="w-full bg-black/30 border border-white/10 rounded-xl p-3 text-white focus:border-brand-primary outline-none"
                >
                   <option value="">Selecione...</option>
                   {drivers.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
             </div>
          </div>
          <div>
             <label className="block text-gray-400 text-xs font-bold mb-2">Descrição do Problema</label>
             <textarea 
               value={newOSDescription} onChange={e => setNewOSDescription(e.target.value)}
               className="w-full h-32 bg-black/30 border border-white/10 rounded-xl p-3 text-white resize-none focus:border-brand-primary outline-none"
               placeholder="Ex: Barulho na suspensão dianteira ao passar em lombadas..."
             />
          </div>
          <div>
            <label className="block text-gray-400 text-xs font-bold mb-2">Prioridade</label>
            <div className="flex gap-2 overflow-x-auto pb-2">
               {['BAIXA', 'MÉDIA', 'ALTA', 'IMEDIATA'].map(lvl => (
                  <button
                     type="button"
                     key={lvl}
                     onClick={() => setNewOSUrgency(lvl as any)}
                     className={`flex-1 min-w-[80px] py-3 rounded-xl text-xs font-bold border transition-all ${newOSUrgency === lvl ? 'bg-brand-primary text-white border-brand-primary' : 'bg-white/5 border-white/10 text-gray-400'}`}
                  >
                     {lvl}
                  </button>
               ))}
            </div>
          </div>
          <button 
            type="submit" disabled={isSubmittingOS}
            className="w-full bg-gradient-to-r from-brand-primary to-brand-secondary hover:from-orange-500 hover:to-blue-500 text-white font-bold py-4 rounded-xl shadow-lg transition-transform active:scale-95 flex justify-center items-center gap-2"
          >
             {isSubmittingOS ? <Loader2 className="animate-spin" /> : <Save className="h-5 w-5" />}
             Gerar Ordem de Serviço
          </button>
       </form>
    </div>
  );

  const renderHistory = () => (
     <div className="glass-panel rounded-2xl overflow-hidden animate-fade-in pb-20 lg:pb-0">
        <div className="p-4 border-b border-white/10 bg-black/20 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
           <h3 className="font-bold text-white flex items-center gap-2"><Archive className="h-5 w-5" /> Histórico Completo</h3>
           <div className="w-full lg:w-auto bg-black/30 p-2 rounded-lg flex items-center gap-2 border border-white/10">
              <Search className="h-4 w-4 text-gray-500" />
              <input placeholder="Buscar OS, Placa..." className="bg-transparent text-sm text-white outline-none w-full lg:w-48" />
           </div>
        </div>
        <div className="overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[600px]">
            <thead className="text-xs text-gray-500 uppercase bg-white/5">
                <tr>
                    <th className="p-4">Data</th>
                    <th className="p-4">Veículo</th>
                    <th className="p-4">Técnico</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Custo Total</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
                {reports.sort((a,b) => b.timestamp - a.timestamp).map(r => {
                    const mech = mechanics.find(m => m.id === r.assignedMechanicId);
                    return (
                        <tr key={r.id} onClick={() => setSelectedReportId(r.id)} className="hover:bg-white/5 cursor-pointer transition-colors">
                            <td className="p-4 text-gray-400">{new Date(r.timestamp).toLocaleDateString()}</td>
                            <td className="p-4 text-white font-bold">{r.vehicleInfo}</td>
                            <td className="p-4 text-gray-300">{mech ? mech.name : '-'}</td>
                            <td className="p-4"><span className={`text-[10px] font-bold px-2 py-1 rounded border ${getStatusColor(r.status).replace('border-l-', 'text-').replace('-500', '-400')} border-${getStatusColor(r.status).replace('border-l-', '').replace('-500', '-500')}/30 bg-${getStatusColor(r.status).replace('border-l-', '').replace('-500', '-500')}/10`}>{r.status}</span></td>
                            <td className="p-4 text-right font-mono text-gray-300">R$ {r.totalCost?.toFixed(2) || '0.00'}</td>
                        </tr>
                    );
                })}
            </tbody>
            </table>
        </div>
     </div>
  );

  const renderRegistries = () => (
     <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-fade-in pb-20">
        <div className="glass-card p-6 lg:p-8 rounded-2xl">
           <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
              <Users className="h-6 w-6 text-brand-secondary" /> Central de Cadastros
           </h3>
           <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
              <button onClick={() => setRegType('DRIVER')} className={`flex-1 min-w-[80px] py-2 rounded-lg text-xs font-bold transition-all ${regType === 'DRIVER' ? 'bg-brand-secondary text-white' : 'bg-white/5 text-gray-400'}`}>Motorista</button>
              <button onClick={() => setRegType('VEHICLE')} className={`flex-1 min-w-[80px] py-2 rounded-lg text-xs font-bold transition-all ${regType === 'VEHICLE' ? 'bg-brand-secondary text-white' : 'bg-white/5 text-gray-400'}`}>Veículo</button>
              <button onClick={() => setRegType('MECHANIC')} className={`flex-1 min-w-[80px] py-2 rounded-lg text-xs font-bold transition-all ${regType === 'MECHANIC' ? 'bg-brand-secondary text-white' : 'bg-white/5 text-gray-400'}`}>Mecânico</button>
           </div>
           <form onSubmit={handleRegister} className="space-y-4">
              <input value={regName} onChange={e => setRegName(e.target.value)} placeholder={regType === 'DRIVER' ? "Nome Completo" : regType === 'MECHANIC' ? "Nome do Técnico" : "Modelo do Veículo"} className="w-full bg-black/30 border border-white/10 rounded-lg p-3 text-white focus:border-brand-secondary outline-none" />
              <input value={regDoc} onChange={e => setRegDoc(e.target.value)} placeholder={regType === 'DRIVER' ? "CNH" : regType === 'MECHANIC' ? "Especialidade (Ex: Elétrica)" : "Placa"} className="w-full bg-black/30 border border-white/10 rounded-lg p-3 text-white focus:border-brand-secondary outline-none" />
              
              {regType !== 'VEHICLE' && (
                 <>
                    <input value={regUsername} onChange={e => setRegUsername(e.target.value)} placeholder="Usuário para Login" className="w-full bg-black/30 border border-white/10 rounded-lg p-3 text-white focus:border-brand-secondary outline-none" />
                    <input value={regPassword} type="password" onChange={e => setRegPassword(e.target.value)} placeholder="Senha" className="w-full bg-black/30 border border-white/10 rounded-lg p-3 text-white focus:border-brand-secondary outline-none" />
                 </>
              )}

              <button className="w-full bg-brand-secondary hover:bg-blue-600 text-white font-bold py-3 rounded-lg mt-2">Salvar Cadastro</button>
           </form>
        </div>
        <div className="glass-panel p-6 rounded-2xl h-96 overflow-y-auto custom-scrollbar">
           <h4 className="text-gray-500 text-xs font-bold uppercase mb-4">Base de Dados - {regType}</h4>
           <div className="space-y-2">
              {regType === 'DRIVER' 
                 ? drivers.map(d => <div key={d.id} className="p-3 bg-white/5 rounded-lg text-white text-sm flex justify-between"><span>{d.name}</span><span className="text-gray-500">{d.licenseNumber}</span></div>)
                 : regType === 'VEHICLE'
                 ? vehicles.map(v => <div key={v.id} className="p-3 bg-white/5 rounded-lg text-white text-sm flex justify-between"><span>{v.model}</span><span className="text-gray-500">{v.plate}</span></div>)
                 : mechanics.map(m => <div key={m.id} className="p-3 bg-white/5 rounded-lg text-white text-sm flex justify-between"><span>{m.name}</span><span className="text-brand-primary text-xs uppercase border border-brand-primary/30 px-2 py-0.5 rounded">{m.specialty}</span></div>)
              }
           </div>
        </div>
     </div>
  );

  // SIDEBAR NAVIGATION (Desktop)
  const navItems: {id: Tab, label: string, icon: any}[] = [
    { id: 'KANBAN', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'PURCHASING', label: 'Compras', icon: ShoppingCart },
    { id: 'STATS', label: 'Stats', icon: BarChart3 },
    { id: 'NEW_OS', label: 'Nova OS', icon: PlusCircle },
    { id: 'HISTORY', label: 'Histórico', icon: Archive },
    { id: 'REGISTRIES', label: 'Cadastros', icon: Settings },
  ];

  return (
    <div className="flex gap-6 h-[calc(100vh-8rem)] lg:h-[calc(100vh-8rem)]">
       {/* Desktop Sidebar */}
       <div className="hidden lg:flex w-64 glass-panel rounded-2xl flex-col p-4 gap-2">
          {navItems.map(item => (
             <button 
               key={item.id}
               onClick={() => {
                   setActiveTab(item.id);
                   setSelectedReportId(null); 
               }}
               className={`flex items-center gap-4 p-3 rounded-xl transition-all group ${
                 activeTab === item.id 
                 ? 'bg-brand-primary text-white shadow-lg shadow-brand-primary/20' 
                 : 'text-gray-400 hover:bg-white/10 hover:text-white'
               }`}
             >
                <item.icon className={`h-6 w-6 ${activeTab === item.id ? 'animate-pulse' : ''}`} />
                <span className="font-bold text-sm">{item.label}</span>
             </button>
          ))}
       </div>

       {/* Mobile Bottom Navigation Bar */}
       <div className="lg:hidden fixed bottom-0 left-0 w-full z-50 glass-panel border-t border-white/10 pb-safe">
           <div className="flex justify-around items-center p-2">
              {navItems.slice(0, 5).map(item => (
                  <button
                    key={item.id}
                    onClick={() => {
                        setActiveTab(item.id);
                        setSelectedReportId(null);
                    }}
                    className={`flex flex-col items-center gap-1 p-2 rounded-lg transition-all ${
                         activeTab === item.id ? 'text-brand-primary scale-110' : 'text-gray-500'
                    }`}
                  >
                      <item.icon className="h-6 w-6" />
                      <span className="text-[9px] font-bold">{item.label}</span>
                  </button>
              ))}
           </div>
       </div>

       {/* Content Area */}
       <div className="flex-1 overflow-y-auto custom-scrollbar relative">
          {activeTab === 'KANBAN' && renderKanban()}
          {activeTab === 'PURCHASING' && renderPurchasingModule()}
          {activeTab === 'STATS' && renderStats()}
          {activeTab === 'NEW_OS' && renderNewOS()}
          {activeTab === 'HISTORY' && renderHistory()}
          {activeTab === 'REGISTRIES' && renderRegistries()}
       </div>

       {/* Detail Modal Overlay (Desktop & General Mobile Logic) */}
       {selectedReportId && activeTab !== 'PURCHASING' && renderSelectedOSModal()}
    </div>
  );
};

export default MaintenanceView;