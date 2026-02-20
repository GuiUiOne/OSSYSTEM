import React, { useState, useEffect } from 'react';
import { UserRole, Report, Driver, Vehicle, Mechanic, User } from './types';
import DriverView from './components/DriverView';
import ManagerView from './components/ManagerView';
import MaintenanceView from './components/MaintenanceView';
import { Truck, ShieldCheck, PlayCircle, Zap, Box, Wrench, LogOut, Lock, User as UserIcon, Eye, EyeOff, Key } from 'lucide-react';

const App = () => {
  const [loading, setLoading] = useState(true);
  
  // Auth State
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [users, setUsers] = useState<User[]>([]);

  // Data State
  const [reports, setReports] = useState<Report[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [mechanics, setMechanics] = useState<Mechanic[]>([]);

  // Load initial data
  useEffect(() => {
    // Splash Screen Logic
    const timer = setTimeout(() => {
      setLoading(false);
    }, 2500);

    // 1. Load Users (or seed defaults)
    const savedUsers = localStorage.getItem('fleet_users');
    if (savedUsers) {
      setUsers(JSON.parse(savedUsers));
    } else {
      const defaultUsers: User[] = [
        { id: 'u1', username: 'admin', password: '123', name: 'Gestor da Frota', role: UserRole.MANAGER },
        { id: 'u2', username: 'tecnico', password: '123', name: 'Carlos Oficina', role: UserRole.MAINTENANCE },
        { id: 'u3', username: 'motorista', password: '123', name: 'João Silva', role: UserRole.DRIVER },
      ];
      setUsers(defaultUsers);
      localStorage.setItem('fleet_users', JSON.stringify(defaultUsers));
    }

    // 2. Load Reports
    const savedReports = localStorage.getItem('fleet_reports');
    if (savedReports) setReports(JSON.parse(savedReports));

    // 3. Load Drivers
    const savedDrivers = localStorage.getItem('fleet_drivers');
    if (savedDrivers) {
      setDrivers(JSON.parse(savedDrivers));
    } else {
      // NOME DEVE SER IGUAL AO DO USUÁRIO 'u3' PARA VINCULAR AUTOMATICAMENTE
      const initialDrivers = [{ id: '1', name: 'João Silva', licenseNumber: '12345678900', phone: '(11) 99999-9999' }];
      setDrivers(initialDrivers);
      localStorage.setItem('fleet_drivers', JSON.stringify(initialDrivers));
    }

    // 4. Load Vehicles
    const savedVehicles = localStorage.getItem('fleet_vehicles');
    if (savedVehicles) {
      setVehicles(JSON.parse(savedVehicles));
    } else {
       const initialVehicles = [{ id: 'v1', model: 'Volvo FH 540', plate: 'ABC-1234', type: 'Caminhão' }];
       setVehicles(initialVehicles);
       localStorage.setItem('fleet_vehicles', JSON.stringify(initialVehicles));
    }

    // 5. Load Mechanics
    const savedMechanics = localStorage.getItem('fleet_mechanics');
    if (savedMechanics) {
      setMechanics(JSON.parse(savedMechanics));
    } else {
      // NOME DEVE SER IGUAL AO DO USUÁRIO 'u2' PARA VINCULAR AUTOMATICAMENTE
      const initialMechanics = [{ id: 'm1', name: 'Carlos Oficina', specialty: 'Motor Diesel' }];
      setMechanics(initialMechanics);
      localStorage.setItem('fleet_mechanics', JSON.stringify(initialMechanics));
    }

    return () => {
      clearTimeout(timer);
    };
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    const user = users.find(u => u.username === loginUsername && u.password === loginPassword);
    
    if (user) {
      setCurrentUser(user);
      setLoginUsername('');
      setLoginPassword('');
    } else {
      setLoginError('Usuário ou senha incorretos.');
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
  };

  // Data Handlers
  const handleAddReport = (report: Report) => {
    const updatedReports = [report, ...reports];
    setReports(updatedReports);
    localStorage.setItem('fleet_reports', JSON.stringify(updatedReports));
  };

  const handleUpdateReport = (updatedReport: Report) => {
    const updatedReports = reports.map(r => r.id === updatedReport.id ? updatedReport : r);
    setReports(updatedReports);
    localStorage.setItem('fleet_reports', JSON.stringify(updatedReports));
  };

  const handleRegisterDriver = (driver: Driver) => {
    const updated = [...drivers, driver];
    setDrivers(updated);
    localStorage.setItem('fleet_drivers', JSON.stringify(updated));
  };

  const handleRegisterVehicle = (vehicle: Vehicle) => {
    const updated = [...vehicles, vehicle];
    setVehicles(updated);
    localStorage.setItem('fleet_vehicles', JSON.stringify(updated));
  };

  const handleRegisterMechanic = (mechanic: Mechanic) => {
    const updated = [...mechanics, mechanic];
    setMechanics(updated);
    localStorage.setItem('fleet_mechanics', JSON.stringify(updated));
  }
  
  const handleRegisterUser = (newUser: User) => {
    const updatedUsers = [...users, newUser];
    setUsers(updatedUsers);
    localStorage.setItem('fleet_users', JSON.stringify(updatedUsers));
  };


  // --- SPLASH SCREEN 3D ANIMATION ---
  if (loading) {
    return (
      <div className="fixed inset-0 z-[100] bg-brand-dark flex flex-col items-center justify-center font-sans overflow-hidden perspective-1000">
        <style>{`
          .cube-spinner {
            width: 80px;
            height: 80px;
            transform-style: preserve-3d;
            animation: spin-cube 2.5s infinite cubic-bezier(0.68, -0.55, 0.265, 1.55);
          }
          .cube-face {
            position: absolute;
            width: 80px;
            height: 80px;
            background: rgba(255, 255, 255, 0.1);
            border: 2px solid rgba(249, 115, 22, 0.5);
            backdrop-filter: blur(10px);
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 0 20px rgba(59, 130, 246, 0.5);
          }
          .face-front  { transform: rotateY(0deg) translateZ(40px); }
          .face-back   { transform: rotateY(180deg) translateZ(40px); }
          .face-right  { transform: rotateY(90deg) translateZ(40px); }
          .face-left   { transform: rotateY(-90deg) translateZ(40px); }
          .face-top    { transform: rotateX(90deg) translateZ(40px); }
          .face-bottom { transform: rotateX(-90deg) translateZ(40px); }

          @keyframes spin-cube {
            0% { transform: rotateX(0deg) rotateY(0deg) rotateZ(0deg); }
            100% { transform: rotateX(360deg) rotateY(360deg) rotateZ(360deg); }
          }
          
          .text-reveal {
            animation: text-reveal 1s ease-out forwards;
            opacity: 0;
            transform: translateY(20px);
          }
          @keyframes text-reveal {
            to { opacity: 1; transform: translateY(0); }
          }
        `}</style>

        <div className="relative">
          {/* 3D Cube */}
          <div className="cube-spinner mb-12">
            <div className="cube-face face-front"><Truck className="text-white w-8 h-8" /></div>
            <div className="cube-face face-back"><Zap className="text-brand-primary w-8 h-8" /></div>
            <div className="cube-face face-right"><Box className="text-brand-secondary w-8 h-8" /></div>
            <div className="cube-face face-left"><Truck className="text-white w-8 h-8" /></div>
            <div className="cube-face face-top"></div>
            <div className="cube-face face-bottom"></div>
          </div>
        </div>

        <div className="text-center z-10 space-y-2">
          <h1 className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-brand-secondary to-brand-primary tracking-tighter text-reveal" style={{animationDelay: '0.2s'}}>
            OS<span className="font-light">SYSTEM</span>
          </h1>
          <p className="text-brand-primary uppercase tracking-[0.4em] text-xs font-bold text-reveal" style={{animationDelay: '0.5s'}}>
            Future Fleet Intelligence
          </p>
        </div>
      </div>
    );
  }

  // Login Screen Component
  if (!currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
        {/* Floating Background */}
        <div className="absolute top-20 left-20 w-64 h-64 bg-brand-primary/10 rounded-full blur-[80px] animate-float"></div>
        <div className="absolute bottom-20 right-20 w-80 h-80 bg-brand-secondary/10 rounded-full blur-[80px] animate-float" style={{animationDelay: '1s'}}></div>
        
        <div className="w-full max-w-md relative z-10 perspective-1000">
          
          <div className="text-center mb-8">
             <div className="inline-flex items-center gap-3 mb-4">
                 <div className="p-3 bg-gradient-to-br from-brand-primary to-brand-secondary rounded-xl shadow-lg">
                    <Truck className="h-8 w-8 text-white" />
                 </div>
                 <h1 className="text-3xl font-bold text-white tracking-tight">OS<span className="font-light">SYSTEM</span></h1>
             </div>
             <p className="text-gray-400">Acesse sua conta para continuar</p>
          </div>

          <div className="glass-card p-8 rounded-2xl shadow-2xl border-t border-white/10 animate-fade-in transform transition-all duration-500 hover:scale-[1.01]">
             <form onSubmit={handleLogin} className="space-y-6">
                
                <div className="space-y-2">
                   <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Usuário</label>
                   <div className="relative group">
                      <UserIcon className="absolute left-4 top-3.5 h-5 w-5 text-gray-500 group-focus-within:text-brand-primary transition-colors" />
                      <input 
                        type="text" 
                        value={loginUsername}
                        onChange={(e) => setLoginUsername(e.target.value)}
                        className="w-full bg-black/30 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white placeholder-gray-600 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary outline-none transition-all"
                        placeholder="Digite seu usuário"
                      />
                   </div>
                </div>

                <div className="space-y-2">
                   <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Senha</label>
                   <div className="relative group">
                      <Key className="absolute left-4 top-3.5 h-5 w-5 text-gray-500 group-focus-within:text-brand-primary transition-colors" />
                      <input 
                        type={showPassword ? "text" : "password"}
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        className="w-full bg-black/30 border border-white/10 rounded-xl py-3 pl-12 pr-12 text-white placeholder-gray-600 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary outline-none transition-all"
                        placeholder="••••••••"
                      />
                      <button 
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-4 top-3.5 text-gray-500 hover:text-white transition-colors"
                      >
                         {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                   </div>
                </div>

                {loginError && (
                  <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg flex items-center gap-2 text-red-400 text-sm">
                     <ShieldCheck className="h-4 w-4" />
                     {loginError}
                  </div>
                )}

                <button 
                  type="submit"
                  className="w-full bg-gradient-to-r from-brand-secondary to-brand-primary hover:from-blue-600 hover:to-orange-600 text-white font-bold py-4 rounded-xl shadow-lg transition-all transform active:scale-95 flex justify-center items-center gap-2"
                >
                   <Lock className="h-4 w-4" /> Entrar no Sistema
                </button>

             </form>
          </div>

          <div className="mt-8 text-center">
             <p className="text-gray-500 text-xs uppercase font-bold tracking-widest mb-2">Credenciais de Acesso (Demo)</p>
             <div className="flex justify-center gap-4 text-xs text-gray-400">
                <span className="bg-white/5 px-2 py-1 rounded">admin / 123</span>
                <span className="bg-white/5 px-2 py-1 rounded">tecnico / 123</span>
                <span className="bg-white/5 px-2 py-1 rounded">motorista / 123</span>
             </div>
          </div>
        </div>
        
        <div className="absolute bottom-6 text-white/20 text-xs font-medium tracking-widest uppercase">
          OS System v3.0 • Secure Access
        </div>
      </div>
    );
  }

  // Main App Interface
  return (
    <div className="min-h-screen flex flex-col font-sans animate-fade-in relative z-10 pb-20 lg:pb-0">
      
      {/* Navigation Bar Glass */}
      <nav className="glass-panel sticky top-0 lg:top-4 mx-0 lg:mx-8 lg:rounded-2xl z-50 mb-4 lg:mt-4 border-x-0 border-t-0 lg:border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg text-white shadow-lg ${
                currentUser.role === UserRole.MAINTENANCE ? 'bg-brand-primary' :
                currentUser.role === UserRole.MANAGER ? 'bg-gradient-to-r from-gray-700 to-gray-900' :
                'bg-brand-secondary'
              }`}>
                {currentUser.role === UserRole.MAINTENANCE ? <Wrench className="h-5 w-5" /> : <Truck className="h-5 w-5" />}
              </div>
              <div>
                <h1 className="text-xl font-bold text-white tracking-tight leading-none">
                  OS<span className="font-light">SYSTEM</span>
                </h1>
                <div className="flex items-center gap-2">
                   <p className="text-[10px] text-gray-400 uppercase tracking-wider font-bold">
                    {currentUser.role === UserRole.MANAGER ? 'Manager Dashboard' : 
                     currentUser.role === UserRole.MAINTENANCE ? 'Service Center' : 'Driver App'}
                  </p>
                  <span className="text-[10px] text-white/50">•</span>
                  <p className="text-[10px] text-brand-primary font-bold uppercase">{currentUser.name}</p>
                </div>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="glass-button px-3 lg:px-4 py-2 rounded-xl text-white hover:bg-white/10 transition-colors text-sm font-medium flex items-center gap-2"
            >
              <LogOut className="h-5 w-5" />
              <span className="hidden md:inline">Sair</span>
            </button>

          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-2 sm:px-6 lg:px-8 py-2 lg:py-8">
        <div>
          {currentUser.role === UserRole.DRIVER && (
            <DriverView 
              user={currentUser}
              onAddReport={handleAddReport} 
              onUpdateReport={handleUpdateReport}
              reports={reports} 
              drivers={drivers}
              vehicles={vehicles}
            />
          )}
          {currentUser.role === UserRole.MANAGER && (
            <ManagerView 
              user={currentUser}
              reports={reports} 
              onRegisterDriver={handleRegisterDriver}
              onRegisterVehicle={handleRegisterVehicle}
              onRegisterUser={handleRegisterUser}
              drivers={drivers}
              vehicles={vehicles}
            />
          )}
          {currentUser.role === UserRole.MAINTENANCE && (
             <MaintenanceView
                user={currentUser}
                reports={reports}
                onUpdateReport={handleUpdateReport}
                onAddReport={handleAddReport}
                onRegisterDriver={handleRegisterDriver}
                onRegisterVehicle={handleRegisterVehicle}
                onRegisterMechanic={handleRegisterMechanic}
                onRegisterUser={handleRegisterUser}
                drivers={drivers}
                vehicles={vehicles}
                mechanics={mechanics}
             />
          )}
        </div>
      </main>
    </div>
  );
};

export default App;