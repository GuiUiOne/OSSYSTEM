import React, { useState, useEffect } from 'react';
import { Report, Driver, Vehicle, UrgencyLevel, User } from '../types';
import { analyzeVehicleIssue } from '../services/geminiService';
import { Loader2, Send, CheckCircle, User as UserIcon, Truck, ChevronRight, AlertCircle, Clock, AlertTriangle, Siren, Save, Lock, CheckSquare, Activity } from 'lucide-react';

interface DriverViewProps {
  user?: User;
  onAddReport: (report: Report) => void;
  onUpdateReport: (report: Report) => void;
  reports: Report[];
  drivers: Driver[];
  vehicles: Vehicle[];
}

const DriverView: React.FC<DriverViewProps> = ({ user, onAddReport, onUpdateReport, reports, drivers, vehicles }) => {
  const [step, setStep] = useState<1 | 2>(1); // 1: Select Identity, 2: Report/Edit
  const [selectedDriverId, setSelectedDriverId] = useState<string>('');
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('');
  
  // Form State
  const [description, setDescription] = useState('');
  const [urgency, setUrgency] = useState<UrgencyLevel>('MÉDIA');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // State for Editing
  const [activeReportId, setActiveReportId] = useState<string | null>(null);

  // Auto-Login: Link Auth User to Driver Entity
  useEffect(() => {
    if (user && user.role === 'DRIVER') {
        const foundDriver = drivers.find(d => d.name === user.name);
        if (foundDriver) {
            setSelectedDriverId(foundDriver.id);
        }
    }
  }, [user, drivers]);

  // When entering step 2, check for existing active report
  useEffect(() => {
    if (step === 2 && selectedDriverId && selectedVehicleId) {
      const activeReport = reports.find(
        r => r.driverId === selectedDriverId && 
             r.vehicleId === selectedVehicleId && 
             r.status === 'ABERTO'
      );

      if (activeReport) {
        setActiveReportId(activeReport.id);
        setDescription(activeReport.description);
        setUrgency(activeReport.userUrgency);
      } else {
        setActiveReportId(null);
        setDescription('');
        setUrgency('MÉDIA');
      }
    }
  }, [step, selectedDriverId, selectedVehicleId, reports]);

  const handleStartShift = () => {
    if (selectedDriverId && selectedVehicleId) {
      setStep(2);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) return;

    setIsSubmitting(true);
    
    // Simulate AI thinking time and call API
    const analysis = await analyzeVehicleIssue(description);

    const driver = drivers.find(d => d.id === selectedDriverId);
    const vehicle = vehicles.find(v => v.id === selectedVehicleId);

    if (activeReportId) {
      // UPDATE EXISTING
      const originalReport = reports.find(r => r.id === activeReportId);
      if (originalReport) {
        const updatedReport: Report = {
          ...originalReport,
          description: description,
          userUrgency: urgency,
          aiAnalysis: analysis, // Update analysis as description might have changed
          timestamp: Date.now() // Optional: Update timestamp on edit? Let's keep original or update.
        };
        onUpdateReport(updatedReport);
      }
    } else {
      // CREATE NEW
      const newReport: Report = {
        id: crypto.randomUUID(),
        driverName: driver?.name || 'Desconhecido',
        driverId: driver?.id || '',
        vehicleId: vehicle?.id || '',
        vehicleInfo: vehicle ? `${vehicle.model} (${vehicle.plate})` : 'Desconhecido',
        description: description,
        userUrgency: urgency,
        timestamp: Date.now(),
        status: 'ABERTO',
        aiAnalysis: analysis
      };
      onAddReport(newReport);
    }

    setIsSubmitting(false);
  };

  const handleFinishReport = () => {
    if (activeReportId) {
      const originalReport = reports.find(r => r.id === activeReportId);
      if (originalReport) {
         if (window.confirm("Deseja realmente encerrar esta OS? Você poderá abrir uma nova em seguida.")) {
            const finishedReport: Report = {
              ...originalReport,
              status: 'CONCLUIDO'
            };
            onUpdateReport(finishedReport);
            setActiveReportId(null);
            setDescription('');
            setUrgency('MÉDIA');
         }
      }
    }
  }

  const getSeverityColor = (sev?: string) => {
    switch(sev) {
      case 'BAIXA': return 'text-green-400 border-green-400/30 bg-green-500/10';
      case 'MÉDIA': return 'text-brand-accent border-brand-accent/30 bg-brand-accent/10';
      case 'ALTA': return 'text-brand-primary border-brand-primary/30 bg-brand-primary/10'; // Orange
      case 'CRÍTICA': return 'text-red-500 border-red-500/30 bg-red-500/10';
      default: return 'text-gray-400 border-gray-600/30 bg-gray-800';
    }
  };

  // Filter only recent reports for this specific driver/vehicle context
  const myReports = reports
    .filter(r => r.driverId === selectedDriverId)
    .sort((a, b) => b.timestamp - a.timestamp);

  // STEP 1: SELECTION SCREEN (3D CARDS)
  if (step === 1) {
    return (
      <div className="max-w-xl mx-auto py-10 perspective-1000">
        <div className="glass-card p-10 rounded-[2rem] transform transition-transform duration-500 hover:rotate-x-2">
          <div className="flex items-center justify-center mb-8">
            <div className="w-16 h-16 bg-gradient-to-br from-brand-secondary to-brand-primary rounded-2xl flex items-center justify-center shadow-[0_0_30px_rgba(59,130,246,0.3)]">
              <UserIcon className="h-8 w-8 text-white" />
            </div>
          </div>
          <h2 className="text-3xl font-bold text-white mb-2 text-center">
            {user && selectedDriverId ? `Olá, ${user.name.split(' ')[0]}!` : 'Identificação'}
          </h2>
          <p className="text-gray-400 text-center mb-10">
            {user && selectedDriverId ? 'Selecione o veículo para iniciar.' : 'Configure sua jornada de hoje'}
          </p>
          
          <div className="space-y-6">
            <div className="group">
              <label className="block text-sm font-semibold text-gray-300 mb-2 ml-1">Quem é você?</label>
              <div className="relative transform transition-all duration-300 hover:scale-[1.02]">
                <div className="absolute left-4 top-4 bg-brand-secondary/20 p-1.5 rounded-lg">
                  <UserIcon className="h-5 w-5 text-brand-secondary" />
                </div>
                {/* LOCKED INPUT FOR AUTH USER */}
                {user && selectedDriverId ? (
                    <div className="w-full bg-black/40 border border-brand-secondary/50 rounded-2xl py-5 pl-14 pr-4 text-white font-bold cursor-not-allowed flex items-center justify-between">
                        <span>{drivers.find(d => d.id === selectedDriverId)?.name}</span>
                        <Lock className="h-4 w-4 text-gray-500" />
                    </div>
                ) : (
                    <select 
                    value={selectedDriverId}
                    onChange={(e) => setSelectedDriverId(e.target.value)}
                    className="w-full bg-black/20 border border-white/10 rounded-2xl py-5 pl-14 pr-4 text-white focus:border-brand-secondary focus:bg-black/40 focus:ring-1 focus:ring-brand-secondary outline-none appearance-none transition shadow-inner"
                    >
                    <option value="">Selecione seu nome...</option>
                    {drivers.map(d => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                    </select>
                )}
              </div>
            </div>

            <div className="group">
              <label className="block text-sm font-semibold text-gray-300 mb-2 ml-1">Veículo</label>
              <div className="relative transform transition-all duration-300 hover:scale-[1.02]">
                <div className="absolute left-4 top-4 bg-brand-primary/20 p-1.5 rounded-lg">
                  <Truck className="h-5 w-5 text-brand-primary" />
                </div>
                <select 
                  value={selectedVehicleId}
                  onChange={(e) => setSelectedVehicleId(e.target.value)}
                  className="w-full bg-black/20 border border-white/10 rounded-2xl py-5 pl-14 pr-4 text-white focus:border-brand-primary focus:bg-black/40 focus:ring-1 focus:ring-brand-primary outline-none appearance-none transition shadow-inner"
                >
                  <option value="">Selecione o veículo...</option>
                  {vehicles.map(v => (
                    <option key={v.id} value={v.id}>{v.model} - {v.plate}</option>
                  ))}
                </select>
              </div>
            </div>

            <button
              onClick={handleStartShift}
              disabled={!selectedDriverId || !selectedVehicleId}
              className="w-full mt-6 bg-gradient-to-r from-brand-secondary to-brand-primary text-white font-bold py-5 px-6 rounded-2xl flex items-center justify-center gap-3 transition-all transform hover:scale-[1.03] disabled:opacity-30 disabled:hover:scale-100 shadow-[0_10px_30px_rgba(59,130,246,0.3)] hover:shadow-[0_20px_50px_rgba(249,115,22,0.5)]"
            >
              <span className="text-lg">Iniciar Jornada</span>
              <ChevronRight className="h-6 w-6" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // STEP 2: REPORT SCREEN
  const currentDriver = drivers.find(d => d.id === selectedDriverId);
  const currentVehicle = vehicles.find(v => v.id === selectedVehicleId);

  return (
    <div className="max-w-2xl mx-auto space-y-8 pb-20">
      
      {/* 3D Glass Header */}
      <div className="glass-panel rounded-2xl p-4 flex items-center justify-between transform transition-transform hover:scale-[1.01]">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center border border-white/10">
            <UserIcon className="h-6 w-6 text-brand-secondary" />
          </div>
          <div>
            <p className="text-white text-lg font-bold">{currentDriver?.name}</p>
            <div className="flex items-center gap-2 text-gray-400 text-sm">
              <Truck className="h-3 w-3" />
              {currentVehicle?.model} <span className="text-white/20">|</span> {currentVehicle?.plate}
            </div>
          </div>
        </div>
        <button onClick={() => setStep(1)} className="glass-button px-4 py-2 rounded-xl text-xs font-bold text-white hover:bg-white/10">
          TROCAR
        </button>
      </div>

      {/* Main Report Form */}
      <div className={`glass-card p-8 rounded-[2rem] relative overflow-hidden transition-all duration-500 ${activeReportId ? 'border-brand-primary/50 shadow-[0_0_50px_rgba(249,115,22,0.15)]' : ''}`}>
        
        {/* Animated Background Blob */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-brand-secondary/10 rounded-full blur-[60px] -translate-y-1/2 translate-x-1/3"></div>

        {activeReportId ? (
           <div className="bg-brand-primary/10 border border-brand-primary/20 rounded-xl p-4 mb-6 flex items-center gap-4 relative z-10 backdrop-blur-md">
              <div className="bg-brand-primary p-2 rounded-lg">
                <Lock className="h-5 w-5 text-white" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white uppercase tracking-wider">OS Em Aberto</h2>
                <p className="text-xs text-brand-primary/80">Finalize esta OS antes de iniciar outra.</p>
              </div>
           </div>
        ) : (
          <h2 className="text-2xl font-bold text-white mb-6 relative z-10 flex items-center gap-3">
            <Activity className="h-6 w-6 text-brand-primary" />
            Nova Ocorrência
          </h2>
        )}
        
        <form onSubmit={handleSubmit} className="space-y-6 relative z-10">
          
          {/* 3D Tactile Buttons for Urgency */}
          <div>
            <label className="block text-xs uppercase text-gray-400 font-bold tracking-widest mb-3">Nível de Urgência</label>
            <div className="grid grid-cols-4 gap-3">
              {[
                { level: 'BAIXA', color: 'green', icon: Clock },
                { level: 'MÉDIA', color: 'yellow', icon: AlertCircle },
                { level: 'ALTA', color: 'orange', icon: AlertTriangle },
                { level: 'IMEDIATA', color: 'red', icon: Siren }
              ].map((item) => (
                <button
                  key={item.level}
                  type="button"
                  onClick={() => setUrgency(item.level as UrgencyLevel)}
                  className={`relative overflow-hidden p-3 rounded-xl flex flex-col items-center justify-center gap-2 transition-all duration-300 transform active:scale-95 border ${
                    urgency === item.level 
                      ? `bg-${item.color}-500 text-white border-${item.color}-400 shadow-lg scale-105` 
                      : 'bg-white/5 text-gray-500 border-white/5 hover:bg-white/10'
                  }`}
                >
                  <div className={`absolute inset-0 opacity-20 bg-${item.color}-500 blur-md`}></div>
                  <item.icon className="h-5 w-5 relative z-10" />
                  <span className="text-[9px] font-black tracking-wider relative z-10">{item.level}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs uppercase text-gray-400 font-bold tracking-widest mb-3">Relato do Problema</label>
            <div className="relative group">
               <div className="absolute -inset-0.5 bg-gradient-to-r from-brand-secondary to-brand-primary rounded-2xl opacity-20 group-hover:opacity-40 transition duration-500 blur"></div>
               <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Descreva o que está acontecendo com o veículo..."
                className="relative w-full h-40 bg-[#0f172a] border border-white/10 rounded-xl p-5 text-white placeholder-gray-600 focus:outline-none focus:bg-[#0f172a]/80 transition-all resize-none text-lg shadow-inner"
              />
            </div>
          </div>

          <div className="flex gap-4 pt-2">
             {activeReportId && (
                <button
                  type="button"
                  onClick={handleFinishReport}
                  className="flex-1 bg-gradient-to-r from-green-600 to-green-500 hover:to-green-400 text-white font-bold py-4 px-6 rounded-2xl flex items-center justify-center gap-2 transition-all shadow-[0_10px_20px_rgba(34,197,94,0.3)] hover:-translate-y-1"
                >
                  <CheckSquare className="h-5 w-5" />
                  Encerrar
                </button>
             )}

            <button
              type="submit"
              disabled={isSubmitting || !description.trim()}
              className={`flex-1 font-bold py-4 px-6 rounded-2xl flex items-center justify-center gap-2 transition-all shadow-lg hover:-translate-y-1 disabled:opacity-50 disabled:translate-y-0 disabled:shadow-none ${
                activeReportId 
                ? 'glass-button text-brand-primary border-brand-primary/30' 
                : 'bg-gradient-to-r from-brand-secondary to-brand-primary text-white shadow-[0_10px_20px_rgba(249,115,22,0.3)]'
              }`}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="animate-spin h-5 w-5" />
                  Processando IA...
                </>
              ) : (
                <>
                  {activeReportId ? <Save className="h-5 w-5" /> : <Send className="h-5 w-5" />}
                  {activeReportId ? 'Salvar Alterações' : 'Enviar Relatório'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Reports List */}
      <div className="space-y-4 perspective-1000">
        <h3 className="text-lg font-bold text-white px-2 flex items-center gap-2">
          <Clock className="h-4 w-4 text-brand-primary" />
          Histórico Recente
        </h3>
        {myReports.length === 0 ? (
          <div className="glass-panel p-10 rounded-2xl flex flex-col items-center justify-center text-center opacity-50">
            <CheckCircle className="h-12 w-12 mb-3 text-gray-500" />
            <p className="text-gray-400">Tudo certo! Nenhuma OS pendente.</p>
          </div>
        ) : (
          myReports.map((report, index) => (
            <div 
              key={report.id} 
              className={`glass-card p-6 rounded-2xl transition-all duration-500 hover:rotate-x-1 ${
                report.id === activeReportId 
                  ? 'border-brand-primary/50 bg-brand-primary/5 transform scale-[1.02]' 
                  : 'hover:border-white/20'
              }`}
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className="flex justify-between items-start mb-4">
                <div className="flex gap-2">
                   <span className="text-[10px] font-bold text-gray-400 bg-white/5 border border-white/5 px-2 py-1 rounded-md">
                    {new Date(report.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                  </span>
                  <span className={`text-[10px] uppercase font-bold px-2 py-1 rounded-md border flex items-center gap-1 ${
                    report.userUrgency === 'IMEDIATA' ? 'text-red-400 border-red-500/30 bg-red-500/10' : 
                    report.userUrgency === 'ALTA' ? 'text-brand-primary border-brand-primary/30 bg-brand-primary/10' :
                    'text-gray-300 border-white/10'
                  }`}>
                    {report.userUrgency}
                  </span>
                </div>
                
                <div className="flex flex-col items-end gap-1">
                  <span className={`text-[10px] uppercase font-bold px-3 py-1 rounded-full border shadow-sm ${getSeverityColor(report.aiAnalysis?.severity)}`}>
                    IA: {report.aiAnalysis?.severity || '...'}
                  </span>
                </div>
              </div>
              <h4 className="font-bold text-white text-lg mb-2 leading-tight">{report.aiAnalysis?.technicalTitle || "Analisando..."}</h4>
              <p className="text-sm text-gray-400 leading-relaxed bg-black/20 p-3 rounded-lg border border-white/5">{report.description}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default DriverView;