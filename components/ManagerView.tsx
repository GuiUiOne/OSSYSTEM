import React, { useState } from 'react';
import { Report, Driver, Vehicle, UrgencyLevel, User, UserRole } from '../types';
import { AlertTriangle, Gauge, Users, Truck, Plus, Check, ArrowLeft, Archive, Siren, FileText, ChevronRight, Wrench, Activity, Search, Lock } from 'lucide-react';

interface ManagerViewProps {
  user?: User;
  reports: Report[];
  onRegisterDriver: (driver: Driver) => void;
  onRegisterVehicle: (vehicle: Vehicle) => void;
  onRegisterUser: (user: User) => void;
  drivers: Driver[];
  vehicles: Vehicle[];
}

const ManagerView: React.FC<ManagerViewProps> = ({ user, reports, onRegisterDriver, onRegisterVehicle, onRegisterUser, drivers, vehicles }) => {
  const [activeTab, setActiveTab] = useState<'monitoramento' | 'cadastros'>('monitoramento');
  
  // Navigation State within Monitoring
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);

  // Form States
  const [newDriverName, setNewDriverName] = useState('');
  const [newDriverLicense, setNewDriverLicense] = useState('');
  const [newDriverUsername, setNewDriverUsername] = useState('');
  const [newDriverPassword, setNewDriverPassword] = useState('');

  const [newVehicleModel, setNewVehicleModel] = useState('');
  const [newVehiclePlate, setNewVehiclePlate] = useState('');

  // --- HELPERS ---

  const handleDriverSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if(newDriverName && newDriverLicense && newDriverUsername && newDriverPassword) {
      // 1. Create Driver Entity
      onRegisterDriver({ id: crypto.randomUUID(), name: newDriverName, licenseNumber: newDriverLicense, phone: '' });
      
      // 2. Create User Login
      onRegisterUser({
          id: crypto.randomUUID(),
          username: newDriverUsername,
          password: newDriverPassword,
          name: newDriverName,
          role: UserRole.DRIVER
      });

      setNewDriverName(''); setNewDriverLicense('');
      setNewDriverUsername(''); setNewDriverPassword('');
      alert(`Motorista e Usuário "${newDriverUsername}" criados com sucesso!`);
    }
  };

  const handleVehicleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if(newVehicleModel && newVehiclePlate) {
      onRegisterVehicle({ id: crypto.randomUUID(), model: newVehicleModel, plate: newVehiclePlate, type: 'Caminhão' });
      setNewVehicleModel(''); setNewVehiclePlate('');
    }
  };

  const getUrgencyStyle = (urgency: UrgencyLevel) => {
    switch(urgency) {
      case 'BAIXA': return 'text-green-400 bg-green-500/10 border-green-500/30';
      case 'MÉDIA': return 'text-brand-accent bg-brand-accent/10 border-brand-accent/30';
      case 'ALTA': return 'text-brand-primary bg-brand-primary/10 border-brand-primary/30'; // Orange
      case 'IMEDIATA': return 'text-red-400 bg-red-500/10 border-red-500/30 animate-pulse';
      default: return 'text-gray-400 bg-gray-800 border-gray-700';
    }
  };

  // --- SUB-VIEWS ---

  // 1. DASHBOARD OVERVIEW (Split View: Maintenance vs Available)
  const renderDashboard = () => {
    // Determine status of each vehicle
    const vehicleStatus = vehicles.map(vehicle => {
      const vehicleReports = reports.filter(r => r.vehicleId === vehicle.id && r.status === 'ABERTO');
      const criticalCount = vehicleReports.filter(r => r.userUrgency === 'IMEDIATA' || r.aiAnalysis?.severity === 'CRÍTICA').length;
      
      const isUnderMaintenance = vehicleReports.length > 0;

      return { vehicle, count: vehicleReports.length, criticalCount, isUnderMaintenance };
    });

    const maintenanceVehicles = vehicleStatus.filter(v => v.isUnderMaintenance).sort((a,b) => b.criticalCount - a.criticalCount);
    const availableVehicles = vehicleStatus.filter(v => !v.isUnderMaintenance);

    const totalFleet = vehicles.length;
    const availableCount = availableVehicles.length;
    const maintenanceCount = maintenanceVehicles.length;
    const healthPercentage = totalFleet > 0 ? (availableCount / totalFleet) * 100 : 100;

    return (
      <div className="space-y-10 animate-fade-in perspective-1000">
        
        {/* Fleet Health Header */}
        <div className="glass-panel p-6 rounded-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-brand-secondary/10 rounded-full blur-[80px]"></div>
          
          <div className="flex flex-col md:flex-row justify-between items-end mb-4 relative z-10">
            <div>
              <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                <Activity className="h-6 w-6 text-brand-secondary" />
                Status da Frota
              </h2>
              <p className="text-gray-400 text-sm mt-1">Visão geral de disponibilidade operacional</p>
            </div>
            <div className="text-right">
              <span className="text-3xl font-bold text-white">{availableCount}</span>
              <span className="text-gray-500 text-sm"> / {totalFleet} Veículos Disponíveis</span>
            </div>
          </div>

          {/* Health Bar */}
          <div className="h-4 w-full bg-black/40 rounded-full overflow-hidden border border-white/5 relative">
            <div 
              className="h-full bg-gradient-to-r from-brand-primary to-brand-secondary transition-all duration-1000 ease-out relative"
              style={{ width: `${healthPercentage}%` }}
            >
              <div className="absolute inset-0 bg-white/20 animate-pulse"></div>
            </div>
          </div>
        </div>

        {/* SECTION 1: VEHICLES UNDER MAINTENANCE */}
        <div>
          <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2 pl-2 border-l-4 border-brand-primary">
            <Wrench className="h-5 w-5 text-brand-primary" />
            Em Manutenção / Com Pendências
            <span className="bg-brand-primary/20 text-brand-primary text-xs px-2 py-0.5 rounded-full border border-brand-primary/30">
              {maintenanceCount}
            </span>
          </h3>

          {maintenanceCount === 0 ? (
            <div className="glass-panel p-8 rounded-2xl flex items-center justify-center gap-4 text-gray-500 border-dashed border-white/10">
              <Check className="h-6 w-6 text-green-500" />
              <span>Nenhum veículo em manutenção no momento.</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {maintenanceVehicles.map(({ vehicle, count, criticalCount }) => (
                <div 
                  key={vehicle.id} 
                  onClick={() => setSelectedVehicleId(vehicle.id)}
                  className={`relative p-6 rounded-2xl border backdrop-blur-md cursor-pointer transition-all duration-300 hover:-translate-y-2 group overflow-hidden ${
                    criticalCount > 0 
                      ? 'bg-red-900/10 border-red-500/40 shadow-[0_0_20px_rgba(220,38,38,0.1)] hover:border-red-500' 
                      : 'bg-brand-primary/5 border-brand-primary/30 hover:border-brand-primary'
                  }`}
                >
                  <div className="flex justify-between items-start mb-4">
                    <div className={`p-3 rounded-xl bg-black/20 ${criticalCount > 0 ? 'text-red-400' : 'text-brand-primary'}`}>
                      <Siren className={`h-6 w-6 ${criticalCount > 0 ? 'animate-pulse' : ''}`} />
                    </div>
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-black/40 text-white border border-white/10">
                      {count} Pendência{count > 1 ? 's' : ''}
                    </span>
                  </div>
                  
                  <h4 className="text-xl font-bold text-white">{vehicle.plate}</h4>
                  <p className="text-gray-400 text-sm mb-4">{vehicle.model}</p>

                  <div className="flex items-center gap-2 text-xs font-medium text-gray-400 bg-black/20 p-2 rounded-lg">
                    <div className={`w-2 h-2 rounded-full ${criticalCount > 0 ? 'bg-red-500' : 'bg-brand-primary'}`}></div>
                    {criticalCount > 0 ? 'Requer Atenção Imediata' : 'Aguardando Reparo'}
                  </div>
                  
                  <div className="absolute bottom-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity">
                    <ChevronRight className="text-white" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* SECTION 2: AVAILABLE FLEET */}
        <div>
          <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2 pl-2 border-l-4 border-green-500">
            <Truck className="h-5 w-5 text-green-500" />
            Frota Disponível
            <span className="bg-green-500/20 text-green-400 text-xs px-2 py-0.5 rounded-full border border-green-500/30">
              {availableCount}
            </span>
          </h3>

          {availableCount === 0 ? (
            <div className="glass-panel p-8 rounded-2xl text-center text-gray-500">
              Todos os veículos estão em manutenção.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {availableVehicles.map(({ vehicle }) => (
                <div 
                  key={vehicle.id} 
                  onClick={() => setSelectedVehicleId(vehicle.id)}
                  className="glass-card p-5 rounded-2xl cursor-pointer hover:bg-white/5 transition-all duration-300 hover:scale-[1.02] border-l-2 border-l-green-500/50 group"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="p-2 bg-green-500/10 rounded-lg text-green-400">
                      <Check className="h-4 w-4" />
                    </div>
                    <span className="text-[10px] text-green-400 uppercase font-bold tracking-wider">Operacional</span>
                  </div>
                  <h4 className="text-lg font-bold text-white group-hover:text-green-400 transition-colors">{vehicle.plate}</h4>
                  <p className="text-gray-500 text-xs">{vehicle.model}</p>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    );
  };

  // 2. VEHICLE DETAIL VIEW
  const renderVehicleDetail = () => {
    const vehicle = vehicles.find(v => v.id === selectedVehicleId);
    if (!vehicle) return null;

    const vehicleReports = reports.filter(r => r.vehicleId === vehicle.id).sort((a, b) => b.timestamp - a.timestamp);
    const openReports = vehicleReports.filter(r => r.status === 'ABERTO');
    const historyReports = vehicleReports.filter(r => r.status !== 'ABERTO');

    return (
      <div className="animate-fade-in space-y-6">
        {/* Header / Back */}
        <div className="flex items-center gap-4 mb-6">
          <button 
            onClick={() => setSelectedVehicleId(null)}
            className="p-3 rounded-xl glass-button text-white hover:bg-white/10 transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h2 className="text-3xl font-bold text-white flex items-center gap-3">
              {vehicle.model} <span className="text-gray-500 font-light text-xl">| {vehicle.plate}</span>
            </h2>
          </div>
        </div>

        {/* Open OS Section */}
        <div className="glass-card rounded-[2rem] overflow-hidden shadow-2xl">
          <div className="p-6 bg-white/5 border-b border-white/5 flex justify-between items-center">
            <h3 className="font-bold text-white flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-brand-primary" />
              Diagnósticos em Aberto <span className="text-gray-500 ml-2 text-sm font-normal">({openReports.length})</span>
            </h3>
          </div>
          <div className="divide-y divide-white/5">
            {openReports.length === 0 ? (
              <div className="p-12 text-center flex flex-col items-center">
                <div className="w-16 h-16 bg-green-500/10 rounded-full flex items-center justify-center mb-4">
                  <Check className="h-8 w-8 text-green-500" />
                </div>
                <p className="text-gray-400 font-medium">Veículo em perfeitas condições.</p>
              </div>
            ) : (
              openReports.map(report => (
                <div key={report.id} className="p-6 hover:bg-white/5 transition-colors">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
                    <div className="flex items-center gap-3">
                      <span className={`px-2 py-1 text-[10px] font-bold uppercase rounded-md border ${getUrgencyStyle(report.userUrgency)}`}>
                        {report.userUrgency}
                      </span>
                      <span className="text-gray-400 text-xs font-mono bg-white/5 px-2 py-1 rounded">
                        {new Date(report.timestamp).toLocaleDateString()}
                      </span>
                      <span className="text-gray-400 text-xs flex items-center gap-1">
                        <Users className="h-3 w-3" /> {report.driverName}
                      </span>
                    </div>
                  </div>
                  
                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <h4 className="text-white font-bold text-lg mb-2">{report.aiAnalysis?.technicalTitle}</h4>
                      <p className="text-gray-400 text-sm leading-relaxed">{report.description}</p>
                    </div>
                    <div className="bg-brand-dark/40 p-4 rounded-xl border border-white/5 text-sm backdrop-blur-md">
                      <p className="text-brand-secondary text-xs font-bold uppercase mb-2 flex items-center gap-2">
                         <div className="w-2 h-2 rounded-full bg-brand-secondary animate-pulse"></div>
                         Análise IA
                      </p>
                      <p className="text-gray-200 mb-3">{report.aiAnalysis?.recommendedAction}</p>
                      <div className="flex items-center justify-between border-t border-white/5 pt-2">
                         <span className="text-xs text-gray-500">Gravidade</span>
                         <span className={`text-xs font-bold ${report.aiAnalysis?.severity === 'CRÍTICA' ? 'text-red-400' : 'text-yellow-400'}`}>
                           {report.aiAnalysis?.severity}
                         </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="mt-6 flex justify-end">
                    <button className="text-xs font-bold bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded-lg transition-all shadow-lg hover:shadow-green-900/40">
                      MARCAR COMO RESOLVIDO
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* History Section */}
        <div className="glass-panel p-6 rounded-2xl">
          <h3 className="text-white font-bold mb-4 flex items-center gap-2 text-sm uppercase tracking-wider opacity-70">
            <Archive className="h-4 w-4" /> Histórico Completo
          </h3>
          <div className="overflow-x-auto">
            {historyReports.length === 0 ? (
               <div className="text-sm text-gray-500 italic">Nenhum registro anterior.</div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="text-gray-500 text-xs uppercase border-b border-white/10">
                  <tr>
                    <th className="p-3 font-medium">Data</th>
                    <th className="p-3 font-medium">Problema</th>
                    <th className="p-3 font-medium">Categoria</th>
                    <th className="p-3 font-medium text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {historyReports.map(r => (
                    <tr key={r.id} className="hover:bg-white/5 transition-colors">
                      <td className="p-3 text-gray-400">{new Date(r.timestamp).toLocaleDateString()}</td>
                      <td className="p-3 text-white font-medium">{r.aiAnalysis?.technicalTitle}</td>
                      <td className="p-3 text-gray-400">{r.aiAnalysis?.category}</td>
                      <td className="p-3 text-right"><span className="text-green-400 bg-green-900/20 border border-green-900 px-2 py-0.5 rounded text-[10px] font-bold">CONCLUÍDO</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    );
  };

  // --- MAIN RENDER ---

  return (
    <div className="space-y-8 pb-20">
      
      {/* Top Tabs (Only show if not in detail view) */}
      {!selectedVehicleId && (
        <div className="flex gap-2 p-1 bg-black/20 rounded-xl w-fit backdrop-blur-md">
          <button
            onClick={() => setActiveTab('monitoramento')}
            className={`px-5 py-2.5 rounded-lg text-sm font-bold transition-all ${activeTab === 'monitoramento' ? 'bg-brand-primary text-white shadow-lg' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
          >
            Monitoramento
          </button>
          <button
            onClick={() => setActiveTab('cadastros')}
            className={`px-5 py-2.5 rounded-lg text-sm font-bold transition-all ${activeTab === 'cadastros' ? 'bg-brand-primary text-white shadow-lg' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
          >
            Cadastros
          </button>
        </div>
      )}

      {/* Content Routing */}
      {activeTab === 'monitoramento' ? (
        selectedVehicleId ? renderVehicleDetail() : renderDashboard()
      ) : (
        /* REGISTRATION FORM */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-fade-in perspective-1000">
          {/* Driver Form */}
          <div className="glass-card rounded-[2rem] p-8 card-lift hover:rotate-y-1">
            <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-3">
              <div className="p-2 bg-brand-secondary/20 rounded-lg"><Users className="h-5 w-5 text-brand-secondary" /></div>
              Novo Motorista
            </h3>
            <form onSubmit={handleDriverSubmit} className="space-y-5">
              <input type="text" value={newDriverName} onChange={e => setNewDriverName(e.target.value)} className="w-full bg-black/20 border border-white/10 rounded-xl p-4 text-white focus:border-brand-secondary focus:bg-black/30 outline-none transition" placeholder="Nome Completo" />
              <input type="text" value={newDriverLicense} onChange={e => setNewDriverLicense(e.target.value)} className="w-full bg-black/20 border border-white/10 rounded-xl p-4 text-white focus:border-brand-secondary focus:bg-black/30 outline-none transition" placeholder="CPF/CNH" />
              
              <div className="grid grid-cols-2 gap-4">
                 <input type="text" value={newDriverUsername} onChange={e => setNewDriverUsername(e.target.value)} className="w-full bg-black/20 border border-white/10 rounded-xl p-4 text-white focus:border-brand-secondary focus:bg-black/30 outline-none transition" placeholder="Usuário Login" />
                 <input type="password" value={newDriverPassword} onChange={e => setNewDriverPassword(e.target.value)} className="w-full bg-black/20 border border-white/10 rounded-xl p-4 text-white focus:border-brand-secondary focus:bg-black/30 outline-none transition" placeholder="Senha" />
              </div>

              <button type="submit" disabled={!newDriverName || !newDriverLicense || !newDriverUsername || !newDriverPassword} className="w-full bg-white/10 hover:bg-brand-secondary disabled:opacity-50 text-white font-bold py-4 rounded-xl transition-all flex justify-center items-center gap-2 mt-2">
                <Plus className="h-4 w-4" /> Cadastrar e Criar Acesso
              </button>
            </form>
            <div className="mt-8 pt-6 border-t border-white/10">
              <h4 className="text-xs text-gray-500 uppercase font-bold mb-3 tracking-widest">Registrados</h4>
              <div className="flex flex-wrap gap-2">{drivers.map(d => (<div key={d.id} className="text-xs font-bold text-gray-300 bg-white/5 border border-white/5 px-3 py-1.5 rounded-full">{d.name}</div>))}</div>
            </div>
          </div>
          
          {/* Vehicle Form */}
          <div className="glass-card rounded-[2rem] p-8 card-lift hover:rotate-y-minus-1">
             <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-3">
              <div className="p-2 bg-brand-primary/20 rounded-lg"><Truck className="h-5 w-5 text-brand-primary" /></div>
              Novo Veículo
            </h3>
            <form onSubmit={handleVehicleSubmit} className="space-y-5">
              <input type="text" value={newVehicleModel} onChange={e => setNewVehicleModel(e.target.value)} className="w-full bg-black/20 border border-white/10 rounded-xl p-4 text-white focus:border-brand-primary focus:bg-black/30 outline-none transition" placeholder="Modelo (Ex: Volvo FH)" />
              <input type="text" value={newVehiclePlate} onChange={e => setNewVehiclePlate(e.target.value)} className="w-full bg-black/20 border border-white/10 rounded-xl p-4 text-white focus:border-brand-primary focus:bg-black/30 outline-none transition" placeholder="Placa (ABC-1234)" />
              <button type="submit" className="w-full bg-white/10 hover:bg-brand-primary text-white font-bold py-4 rounded-xl transition-all flex justify-center items-center gap-2 mt-2">
                <Plus className="h-4 w-4" /> Cadastrar
              </button>
            </form>
            <div className="mt-8 pt-6 border-t border-white/10">
              <h4 className="text-xs text-gray-500 uppercase font-bold mb-3 tracking-widest">Frota Atual</h4>
              <div className="flex flex-wrap gap-2">{vehicles.map(v => (<div key={v.id} className="text-xs font-bold text-gray-300 bg-white/5 border border-white/5 px-3 py-1.5 rounded-full">{v.plate}</div>))}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManagerView;